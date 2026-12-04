import { SimulationError } from "../shared/errors.js";
import { EngineEventBus } from "../shared/events.js";
import { Graph } from "../graph/Graph.js";
import { NavigationPlanner } from "../navigation/NavigationPlanner.js";
import { euclideanDistance } from "../geometry/geometry.js";
import type { ID, Vector2, WeightMetric } from "../shared/types.js";

export type SimulationStatus = "idle" | "moving" | "blocked" | "completed";

export interface SimulatedEntity {
  id: ID;
  position: Vector2;
  routeNodeIds: ID[];
  segmentIndex: number;
  segmentProgress: number;
  speedUnitsPerSecond: number;
  status: SimulationStatus;
}

export interface SimulationEntityConfig {
  id: ID;
  startNodeId: ID;
  speedUnitsPerSecond: number;
}

export interface SimulationObstacle {
  id: ID;
  blocksEdgeIds: ID[];
  active: boolean;
}

export interface HiddenTarget {
  id: ID;
  nodeId: ID;
  revealed: boolean;
}

export interface DeliveryTaskConfig {
  id: ID;
  entityId: ID;
  pickupNodeId: ID;
  destinationNodeId: ID;
  metric: WeightMetric;
}

export interface DeliveryTask {
  id: ID;
  entityId: ID;
  pickupNodeId: ID;
  destinationNodeId: ID;
  metric: WeightMetric;
  status: "to-pickup" | "in-transit" | "blocked" | "delivered";
  phaseBeforeBlocked?: "to-pickup" | "in-transit";
}

function cloneEntity(entity: SimulatedEntity): SimulatedEntity {
  return { ...entity, position: { ...entity.position }, routeNodeIds: [...entity.routeNodeIds] };
}

export class SimulationEngine {
  private readonly entities = new Map<ID, SimulatedEntity>();
  private readonly planner: NavigationPlanner;
  private readonly obstacles = new Map<ID, SimulationObstacle>();
  private readonly hiddenTargets = new Map<ID, HiddenTarget>();
  private readonly deliveryTasks = new Map<ID, DeliveryTask>();
  private readonly trafficMultipliers = new Map<ID, number>();
  private readonly baseTravelTimes = new Map<ID, number>();

  constructor(private readonly graph: Graph, private readonly eventBus: EngineEventBus = new EngineEventBus()) {
    this.planner = new NavigationPlanner(graph, eventBus);
  }

  public addEntity(config: SimulationEntityConfig): SimulatedEntity {
    if (this.entities.has(config.id)) {
      throw new SimulationError("DUPLICATE_ENTITY", `Entity '${config.id}' already exists.`, { entityId: config.id });
    }
    if (!Number.isFinite(config.speedUnitsPerSecond) || config.speedUnitsPerSecond <= 0) {
      throw new SimulationError("INVALID_ENTITY_SPEED", "Entity speed must be a positive finite number.", {
        speedUnitsPerSecond: config.speedUnitsPerSecond,
      });
    }
    const node = this.graph.requireNode(config.startNodeId);
    if (!node.position) {
      throw new SimulationError("MISSING_NODE_POSITION", `Node '${config.startNodeId}' has no 2D position for simulation.`, {
        nodeId: config.startNodeId,
      });
    }
    const entity: SimulatedEntity = {
      id: config.id,
      position: { ...node.position },
      routeNodeIds: [config.startNodeId],
      segmentIndex: 0,
      segmentProgress: 0,
      speedUnitsPerSecond: config.speedUnitsPerSecond,
      status: "idle",
    };
    this.entities.set(entity.id, entity);
    this.publish(entity);
    return cloneEntity(entity);
  }

  public removeEntity(entityId: ID): boolean {
    return this.entities.delete(entityId);
  }

  public getEntity(entityId: ID): SimulatedEntity | undefined {
    const entity = this.entities.get(entityId);
    return entity ? cloneEntity(entity) : undefined;
  }

  public getEntities(): SimulatedEntity[] {
    return [...this.entities.values()].map(cloneEntity);
  }

  public assignRoute(entityId: ID, pathNodeIds: ID[]): SimulatedEntity {
    const entity = this.requireEntity(entityId);
    if (pathNodeIds.length === 0) {
      throw new SimulationError("EMPTY_ROUTE", "An entity route must contain at least one node.", { entityId });
    }
    const firstNode = this.graph.requireNode(pathNodeIds[0] as ID);
    if (!firstNode.position) {
      throw new SimulationError("MISSING_NODE_POSITION", `Node '${firstNode.id}' has no 2D position.`, { nodeId: firstNode.id });
    }
    for (let index = 1; index < pathNodeIds.length; index += 1) {
      const source = pathNodeIds[index - 1];
      const target = pathNodeIds[index];
      if (!source || !target) continue;
      const edge = this.graph.getEdgeBetween(source, target, true);
      if (!edge || edge.blocked) {
        throw new SimulationError("INVALID_ROUTE_EDGE", `Route segment '${source}' to '${target}' is missing or blocked.`, {
          source,
          target,
        });
      }
      const targetNode = this.graph.requireNode(target);
      if (!targetNode.position) {
        throw new SimulationError("MISSING_NODE_POSITION", `Node '${target}' has no 2D position.`, { nodeId: target });
      }
    }
    entity.position = { ...firstNode.position };
    entity.routeNodeIds = [...pathNodeIds];
    entity.segmentIndex = 0;
    entity.segmentProgress = 0;
    entity.status = pathNodeIds.length > 1 ? "moving" : "completed";
    this.publish(entity);
    this.revealTargetsAtNode(entity, firstNode.id);
    return cloneEntity(entity);
  }

  public tick(deltaMs: number): SimulatedEntity[] {
    if (!Number.isFinite(deltaMs) || deltaMs < 0) {
      throw new SimulationError("INVALID_DELTA", "Simulation delta must be finite and non-negative.", { deltaMs });
    }
    for (const entity of this.entities.values()) {
      if (entity.status !== "moving" || deltaMs === 0) continue;
      let remaining = (entity.speedUnitsPerSecond * deltaMs) / 1000;
      while (remaining > 1e-9 && entity.segmentIndex < entity.routeNodeIds.length - 1) {
        const sourceId = entity.routeNodeIds[entity.segmentIndex];
        const targetId = entity.routeNodeIds[entity.segmentIndex + 1];
        if (!sourceId || !targetId) break;
        const edge = this.graph.getEdgeBetween(sourceId, targetId, true);
        if (!edge || edge.blocked) {
          entity.status = "blocked";
          this.markTaskBlocked(entity.id);
          break;
        }
        const trafficMultiplier = this.trafficMultipliers.get(edge.id) ?? 1;
        const segmentBudget = remaining / trafficMultiplier;
        const source = this.graph.requireNode(sourceId);
        const target = this.graph.requireNode(targetId);
        if (!source.position || !target.position) {
          throw new SimulationError("MISSING_NODE_POSITION", "Every route node must have a 2D position.", {
            sourceId,
            targetId,
          });
        }
        const segmentLength = euclideanDistance(source.position, target.position);
        if (segmentLength <= 1e-9) {
          entity.position = { ...target.position };
          entity.segmentIndex += 1;
          entity.segmentProgress = 0;
          remaining = 0;
          this.revealTargetsAtNode(entity, targetId);
          continue;
        }
        const distanceRemaining = segmentLength - entity.segmentProgress;
        const movement = Math.min(segmentBudget, distanceRemaining);
        entity.segmentProgress += movement;
        remaining -= movement * trafficMultiplier;
        const ratio = entity.segmentProgress / segmentLength;
        entity.position = {
          x: source.position.x + (target.position.x - source.position.x) * ratio,
          y: source.position.y + (target.position.y - source.position.y) * ratio,
        };
        if (entity.segmentProgress >= segmentLength - 1e-9) {
          entity.position = { ...target.position };
          entity.segmentIndex += 1;
          entity.segmentProgress = 0;
          this.revealTargetsAtNode(entity, targetId);
        }
      }
      if (entity.status === "moving" && entity.segmentIndex >= entity.routeNodeIds.length - 1) {
        entity.status = "completed";
        this.advanceDeliveryTask(entity);
      }
      this.publish(entity);
    }
    return this.getEntities();
  }

  public blockRoad(edgeId: ID): void {
    this.planner.blockRoad(edgeId);
    const edge = this.graph.requireEdge(edgeId);
    for (const entity of this.entities.values()) {
      if (entity.status !== "moving") continue;
      const currentSource = entity.routeNodeIds[entity.segmentIndex];
      const currentTarget = entity.routeNodeIds[entity.segmentIndex + 1];
      const isCurrentSegment =
        (edge.source === currentSource && edge.target === currentTarget) ||
        (!(edge.directed ?? this.graph.directed) && edge.source === currentTarget && edge.target === currentSource);
      if (isCurrentSegment) {
        entity.status = "blocked";
        this.markTaskBlocked(entity.id);
        this.publish(entity);
      }
    }
  }

  public unblockRoad(edgeId: ID): void {
    const blockedByObstacle = [...this.obstacles.values()].some(
      (obstacle) => obstacle.active && obstacle.blocksEdgeIds.includes(edgeId),
    );
    if (blockedByObstacle) return;
    this.planner.unblockRoad(edgeId);
  }

  public registerObstacle(config: { id: ID; blocksEdgeIds: ID[]; active?: boolean }): SimulationObstacle {
    if (this.obstacles.has(config.id)) {
      throw new SimulationError("DUPLICATE_OBSTACLE", `Obstacle '${config.id}' already exists.`, { obstacleId: config.id });
    }
    for (const edgeId of config.blocksEdgeIds) this.graph.requireEdge(edgeId);
    const obstacle: SimulationObstacle = {
      id: config.id,
      blocksEdgeIds: [...new Set(config.blocksEdgeIds)],
      active: config.active ?? true,
    };
    this.obstacles.set(obstacle.id, obstacle);
    if (obstacle.active) for (const edgeId of obstacle.blocksEdgeIds) this.blockRoad(edgeId);
    this.eventBus.publish("OBSTACLE_UPDATED", {
      obstacleId: obstacle.id,
      active: obstacle.active,
      blockedEdgeIds: [...obstacle.blocksEdgeIds],
    });
    return { ...obstacle, blocksEdgeIds: [...obstacle.blocksEdgeIds] };
  }

  public setObstacleActive(obstacleId: ID, active: boolean): void {
    const obstacle = this.obstacles.get(obstacleId);
    if (!obstacle) throw new SimulationError("UNKNOWN_OBSTACLE", `Obstacle '${obstacleId}' does not exist.`, { obstacleId });
    if (obstacle.active === active) return;
    obstacle.active = active;
    for (const edgeId of obstacle.blocksEdgeIds) {
      if (active) {
        this.blockRoad(edgeId);
      } else {
        const blockedByAnother = [...this.obstacles.values()].some(
          (other) => other.id !== obstacleId && other.active && other.blocksEdgeIds.includes(edgeId),
        );
        if (!blockedByAnother) this.unblockRoad(edgeId);
      }
    }
    this.eventBus.publish("OBSTACLE_UPDATED", {
      obstacleId,
      active,
      blockedEdgeIds: [...obstacle.blocksEdgeIds],
    });
  }

  public removeObstacle(obstacleId: ID): boolean {
    const obstacle = this.obstacles.get(obstacleId);
    if (!obstacle) return false;
    if (obstacle.active) this.setObstacleActive(obstacleId, false);
    return this.obstacles.delete(obstacleId);
  }

  public setTrafficMultiplier(edgeId: ID, multiplier: number): void {
    if (!Number.isFinite(multiplier) || multiplier < 1 || multiplier > 20) {
      throw new SimulationError("INVALID_TRAFFIC_MULTIPLIER", "Traffic multiplier must be between 1 and 20.", { multiplier });
    }
    const edge = this.graph.requireEdge(edgeId);
    const baseTime = this.baseTravelTimes.get(edgeId) ?? edge.weights?.time ?? edge.weights?.distance;
    if (baseTime === undefined) {
      throw new SimulationError("MISSING_TRAVEL_TIME", `Edge '${edgeId}' has no time or distance weight to scale.`, { edgeId });
    }
    this.baseTravelTimes.set(edgeId, baseTime);
    this.trafficMultipliers.set(edgeId, multiplier);
    const travelTime = baseTime * multiplier;
    this.graph.updateEdgeWeights(edgeId, { time: travelTime });
    this.eventBus.publish("TRAFFIC_UPDATED", { edgeId, multiplier, travelTime });
  }

  public registerHiddenTarget(config: { id: ID; nodeId: ID }): HiddenTarget {
    if (this.hiddenTargets.has(config.id)) {
      throw new SimulationError("DUPLICATE_HIDDEN_TARGET", `Hidden target '${config.id}' already exists.`, { targetId: config.id });
    }
    this.graph.requireNode(config.nodeId);
    const target: HiddenTarget = { id: config.id, nodeId: config.nodeId, revealed: false };
    this.hiddenTargets.set(target.id, target);
    return { ...target };
  }

  public revealHiddenTarget(targetId: ID, entityId: ID): HiddenTarget {
    const target = this.hiddenTargets.get(targetId);
    if (!target) throw new SimulationError("UNKNOWN_HIDDEN_TARGET", `Hidden target '${targetId}' does not exist.`, { targetId });
    this.requireEntity(entityId);
    target.revealed = true;
    this.eventBus.publish("HIDDEN_TARGET_REVEALED", { targetId, nodeId: target.nodeId, entityId });
    return { ...target };
  }

  public getHiddenTargets(): HiddenTarget[] {
    return [...this.hiddenTargets.values()].map((target) => ({ ...target }));
  }

  public createDeliveryTask(config: DeliveryTaskConfig): DeliveryTask {
    if (this.deliveryTasks.has(config.id)) {
      throw new SimulationError("DUPLICATE_DELIVERY_TASK", `Delivery task '${config.id}' already exists.`, { taskId: config.id });
    }
    const entity = this.requireEntity(config.entityId);
    this.graph.requireNode(config.pickupNodeId);
    this.graph.requireNode(config.destinationNodeId);
    if (entity.status === "moving" || entity.status === "blocked") {
      throw new SimulationError("ENTITY_BUSY", "A delivery task can only be assigned to an idle or completed entity.", { entityId: entity.id });
    }
    const currentNodeId = entity.routeNodeIds[entity.routeNodeIds.length - 1];
    if (!currentNodeId) throw new SimulationError("MISSING_ENTITY_NODE", "Entity has no current graph node.", { entityId: entity.id });
    const pickupRoute = this.planner.shortestWeightedPath(currentNodeId, config.pickupNodeId, config.metric);
    if (!pickupRoute.reachable) {
      throw new SimulationError("PICKUP_UNREACHABLE", "The pickup location cannot be reached.", { taskId: config.id });
    }
    const task: DeliveryTask = {
      id: config.id,
      entityId: config.entityId,
      pickupNodeId: config.pickupNodeId,
      destinationNodeId: config.destinationNodeId,
      metric: config.metric,
      status: "to-pickup",
    };
    this.deliveryTasks.set(task.id, task);
    this.assignRoute(entity.id, pickupRoute.pathNodeIds);
    if (entity.status === "completed") this.advanceDeliveryTask(entity);
    this.publishDeliveryTask(task);
    return { ...task };
  }

  public getDeliveryTask(taskId: ID): DeliveryTask | undefined {
    const task = this.deliveryTasks.get(taskId);
    return task ? { ...task } : undefined;
  }

  public recalculateEntityRoute(entityId: ID, metric: WeightMetric): boolean {
    const entity = this.requireEntity(entityId);
    const task = [...this.deliveryTasks.values()].find((item) => item.entityId === entityId && item.status === "blocked");
    const destinationId = task?.phaseBeforeBlocked === "in-transit"
      ? task.destinationNodeId
      : entity.routeNodeIds[entity.routeNodeIds.length - 1];
    const restartNodeId = task?.phaseBeforeBlocked === "in-transit" && entity.status === "completed"
      ? task.pickupNodeId
      : entity.routeNodeIds[entity.segmentIndex];
    if (!destinationId || !restartNodeId) return false;
    const result = this.planner.recalculateRoute(restartNodeId, destinationId, metric);
    if (!result.reachable) return false;
    const restartNode = this.graph.requireNode(restartNodeId);
    if (!restartNode.position) return false;
    entity.position = { ...restartNode.position };
    this.assignRoute(entityId, result.pathNodeIds);
    if (task) {
      task.status = task.phaseBeforeBlocked ?? "in-transit";
      delete task.phaseBeforeBlocked;
      this.publishDeliveryTask(task);
      if (entity.status === "completed") this.advanceDeliveryTask(entity);
    }
    return true;
  }

  private revealTargetsAtNode(entity: SimulatedEntity, nodeId: ID): void {
    for (const target of this.hiddenTargets.values()) {
      if (!target.revealed && target.nodeId === nodeId) this.revealHiddenTarget(target.id, entity.id);
    }
  }

  private markTaskBlocked(entityId: ID): void {
    const task = [...this.deliveryTasks.values()].find((item) => item.entityId === entityId && item.status !== "delivered");
    if (!task || task.status === "blocked" || task.status === "delivered") return;
    task.phaseBeforeBlocked = task.status;
    task.status = "blocked";
    this.publishDeliveryTask(task);
  }

  private advanceDeliveryTask(entity: SimulatedEntity): void {
    const task = [...this.deliveryTasks.values()].find((item) => item.entityId === entity.id && item.status !== "delivered");
    if (!task) return;
    if (task.status === "to-pickup") {
      task.status = "in-transit";
      this.publishDeliveryTask(task);
      const route = this.planner.shortestWeightedPath(task.pickupNodeId, task.destinationNodeId, task.metric);
      if (!route.reachable) {
        task.status = "blocked";
        task.phaseBeforeBlocked = "in-transit";
        this.publishDeliveryTask(task);
        return;
      }
      this.assignRoute(entity.id, route.pathNodeIds);
      if (entity.status === "completed") this.advanceDeliveryTask(entity);
      return;
    }
    if (task.status === "in-transit") {
      task.status = "delivered";
      this.publishDeliveryTask(task);
    }
  }

  private publishDeliveryTask(task: DeliveryTask): void {
    this.eventBus.publish("DELIVERY_TASK_UPDATED", {
      taskId: task.id,
      entityId: task.entityId,
      status: task.status,
      pickupNodeId: task.pickupNodeId,
      destinationNodeId: task.destinationNodeId,
    });
  }

  private requireEntity(entityId: ID): SimulatedEntity {
    const entity = this.entities.get(entityId);
    if (!entity) throw new SimulationError("UNKNOWN_ENTITY", `Entity '${entityId}' does not exist.`, { entityId });
    return entity;
  }

  private publish(entity: SimulatedEntity): void {
    this.eventBus.publish("SIMULATION_UPDATED", {
      entityId: entity.id,
      position: { ...entity.position },
      status: entity.status,
      routeNodeIds: [...entity.routeNodeIds],
    });
  }
}
