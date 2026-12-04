#!/usr/bin/env python3
"""Validate The World Is a Network Agent 2 curriculum package."""
from pathlib import Path
import json, sys

ROOT = Path(__file__).resolve().parents[1]
CURR = ROOT / "curriculum"
REPORT = {"status":"PASS", "checks":[], "errors":[], "warnings":[], "counts":{}}

def check(name, condition, message=""):
    REPORT["checks"].append({"name":name,"passed":bool(condition)})
    if not condition:
        REPORT["errors"].append({"check":name,"message":message or "Check failed"})

def load(path):
    return json.loads(path.read_text(encoding="utf-8"))

worlds = load(CURR / "worlds.json")
levels = load(CURR / "all-levels.json")
check("six_worlds", len(worlds)==6, f"Expected 6 worlds, found {len(worlds)}")
check("thirty_six_levels", len(levels)==36, f"Expected 36 levels, found {len(levels)}")
world_ids=[w["id"] for w in worlds]
level_ids=[l["id"] for l in levels]
check("unique_world_ids",len(world_ids)==len(set(world_ids)))
check("unique_level_ids",len(level_ids)==len(set(level_ids)))
level_by_id={l["id"]:l for l in levels}
check("valid_world_references",all(l["worldId"] in world_ids for l in levels))
check("all_world_level_ids_exist",all(all(x in level_by_id for x in w["levelIds"]) for w in worlds))
check("world_level_lists_match",all(set(w["levelIds"])=={l["id"] for l in levels if l["worldId"]==w["id"]} for w in worlds))

expected_templates={"island-explorer":"island-world","network-city":"network-city","space-detective":"space-environment","grid-city":"grid-city","route-masters":"route-environment","navigator-hq":"navigation-hq"}
check("supported_world_templates",all(l["environment"]["templateId"]==expected_templates[l["worldId"]] for l in levels))
stage_ok=True
for w in worlds:
    wlevels=sorted([l for l in levels if l["worldId"]==w["id"]],key=lambda x:x["order"])
    stages=[l["difficulty"] for l in wlevels]
    if len(wlevels)!=6 or stages.count("discover")!=2 or stages.count("experiment")!=2 or stages.count("master")!=2:
        stage_ok=False
check("two_levels_per_stage_per_world",stage_ok,"Each world must have 2 Discover, 2 Experiment and 2 Master levels")

condition_required={
 "reach-target":["targetNodeId"],"path-uses-existing-edges":[],"choice-selected":["interactionId","value"],
 "path-is-unweighted-shortest":[],"backtracked-at-least":["minimumCount"],"each-node-visited-at-most-once":[],
 "node-degree-at-least":["nodeId","minimumDegree"],"graph-connected":["nodeIds"],"no-isolated-nodes":[],
 "connected-components-at-most":["maximumComponents"],"network-connected-after-block":["blockedEdgeId"],
 "position-within-tolerance":["targetPosition","tolerance"],"coordinate-match":["targetPosition","tolerance"],
 "visit-nodes-in-order":["nodeIds"],"numeric-value-within-tolerance":["interactionId","expectedValue","tolerance"],
 "path-cost-at-most":["metric","maximumCost"],"path-is-optimal-for-metric":["metric"],"path-avoids-blocked-edges":[],
 "route-recalculated-after-change":["changeId"],"network-cost-at-most":["metric","maximumCost"],
 "edge-unblocked":["edgeId"],"graph-reachable":["fromNodeId","toNodeId"]}
ref_errors=[]
for l in levels:
    lid=l["id"]
    check(f"{lid}:objectives",bool(l.get("learningObjectives")) and bool(l.get("mission",{}).get("objective")))
    check(f"{lid}:narrative",bool(l.get("narrative",{}).get("introduction")))
    check(f"{lid}:hints",len(l.get("hints",[]))>=3 and [h["order"] for h in l["hints"]]==sorted(h["order"] for h in l["hints"]))
    check(f"{lid}:both_age_groups",set(l.get("ageGroups",[]))=={"year-3-4","year-5-6"})
    check(f"{lid}:assessment_mapping",bool(l.get("assessment",{}).get("criteria")) and set(l["assessment"]["skillIds"]).issuperset({c["skillId"] for c in l["assessment"]["criteria"]}))
    check(f"{lid}:success_conditions",len(l.get("mission",{}).get("successConditions",[]))>0)
    graph=l.get("graph")
    node_ids=set(); edge_ids=set()
    if graph:
        node_ids={n["id"] for n in graph.get("nodes",[])}
        edge_ids={e["id"] for e in graph.get("edges",[])}
        if len(node_ids)!=len(graph.get("nodes",[])): ref_errors.append(f"{lid}: duplicate node IDs")
        if len(edge_ids)!=len(graph.get("edges",[])): ref_errors.append(f"{lid}: duplicate edge IDs")
        for e in graph.get("edges",[]):
            if e["source"] not in node_ids or e["target"] not in node_ids:
                ref_errors.append(f"{lid}: edge {e['id']} has unknown endpoint")
            for metric,value in e.get("weights",{}).items():
                if value < 0: ref_errors.append(f"{lid}: negative {metric} weight")
        for anchor in [l.get("mission",{}).get("startNodeId"),l.get("mission",{}).get("targetNodeId")]:
            if anchor and anchor not in node_ids: ref_errors.append(f"{lid}: mission anchor {anchor} missing")
    for c in l.get("mission",{}).get("successConditions",[]):
        typ=c.get("type")
        if typ not in condition_required: ref_errors.append(f"{lid}: unsupported condition type {typ}")
        else:
            for field in condition_required[typ]:
                if field not in c: ref_errors.append(f"{lid}: condition {typ} missing {field}")
        if graph:
            for field in ("nodeId","targetNodeId","fromNodeId","toNodeId"):
                if field in c and c[field] not in node_ids: ref_errors.append(f"{lid}: condition {field}={c[field]} missing")
            for field in ("nodeIds",):
                for ref in c.get(field,[]):
                    if ref not in node_ids: ref_errors.append(f"{lid}: condition node reference {ref} missing")
            for field in ("edgeId","blockedEdgeId"):
                if field in c and c[field] not in edge_ids: ref_errors.append(f"{lid}: condition {field}={c[field]} missing")
    if l.get("unlockRequirements"):
        for req in l["unlockRequirements"]:
            if req not in level_by_id: ref_errors.append(f"{lid}: unlock {req} missing")
    if "geometry" in l:
        g=l["geometry"]
        if g.get("tolerance",0)<0: ref_errors.append(f"{lid}: negative geometry tolerance")
        for rp in g.get("referencePoints",[]):
            if rp.get("measuredDistance",0)<0: ref_errors.append(f"{lid}: negative measurement")
check("all_graph_and_condition_references",not ref_errors,"; ".join(ref_errors[:25]))

# Per-world order, unlock chain and package file parity.
progression_errors=[]
for wi,w in enumerate(worlds):
    wlevels=sorted([l for l in levels if l["worldId"]==w["id"]],key=lambda x:x["order"])
    if [x["order"] for x in wlevels] != [1,2,3,4,5,6]: progression_errors.append(f"{w['id']}: level order should be 1..6")
    for i,l in enumerate(wlevels):
        expected=[wlevels[i-1]["id"]] if i else ([sorted([x for x in levels if x["worldId"]==worlds[wi-1]["id"]],key=lambda x:x["order"])[-1]["id"]] if wi>0 else [])
        if l.get("unlockRequirements",[])!=expected: progression_errors.append(f"{l['id']}: expected unlock {expected}")
check("progression_chain",not progression_errors,"; ".join(progression_errors))

schema_results=[]
try:
    import jsonschema
    for name,data in [("level",levels[0]),("world",worlds[0]),("assessment",levels[0]["assessment"])]:
        schema=load(CURR/"schemas"/(name+".schema.json"))
        try:
            jsonschema.Draft202012Validator.check_schema(schema)
            validator=jsonschema.Draft202012Validator(schema)
            errors=list(validator.iter_errors(data))
            schema_results.append({"schema":name,"valid":not errors,"errors":[e.message for e in errors[:5]]})
        except Exception as exc:
            schema_results.append({"schema":name,"valid":False,"errors":[str(exc)]})
    # Validate every record rather than only the representative records.
    lv_schema=load(CURR/"schemas"/"level.schema.json")
    w_schema=load(CURR/"schemas"/"world.schema.json")
    a_schema=load(CURR/"schemas"/"assessment.schema.json")
    lv_errors=[(l["id"],e.message) for l in levels for e in jsonschema.Draft202012Validator(lv_schema).iter_errors(l)]
    w_errors=[(w["id"],e.message) for w in worlds for e in jsonschema.Draft202012Validator(w_schema).iter_errors(w)]
    a_errors=[(l["id"],e.message) for l in levels for e in jsonschema.Draft202012Validator(a_schema).iter_errors(l["assessment"])]
    schema_all_ok=not (lv_errors or w_errors or a_errors)
    REPORT["schemaValidation"]={"available":True,"valid":schema_all_ok,"levelErrors":lv_errors[:20],"worldErrors":w_errors[:10],"assessmentErrors":a_errors[:10]}
    check("json_schema_validation",schema_all_ok,"Schema errors: "+str(REPORT["schemaValidation"]))
except ImportError:
    REPORT["schemaValidation"]={"available":False,"valid":None,"message":"jsonschema is not installed; structural validation still ran."}
    REPORT["warnings"].append("JSON Schema validation skipped because jsonschema is not installed.")

REPORT["counts"]={"worlds":len(worlds),"levels":len(levels),"levelsPerWorld":{w["id"]:len(w["levelIds"]) for w in worlds},"difficultyDistribution":{d:sum(1 for l in levels if l["difficulty"]==d) for d in ["discover","experiment","master"]},"conditionTypes":sorted({c["type"] for l in levels for c in l["mission"]["successConditions"]}),"uniqueSkills":len({s for l in levels for s in l["assessment"]["skillIds"]})}
REPORT["status"]="PASS" if not REPORT["errors"] else "FAIL"
(ROOT/"validation_report.json").write_text(json.dumps(REPORT,indent=2,ensure_ascii=False)+"\n",encoding="utf-8")
lines=["# Curriculum Validation Report","",f"**Status:** {REPORT['status']}","",f"- Worlds: {len(worlds)}",f"- Levels: {len(levels)}",f"- Difficulty distribution: {REPORT['counts']['difficultyDistribution']}",f"- Unique skill IDs: {REPORT['counts']['uniqueSkills']}",f"- JSON Schema validation available: {REPORT['schemaValidation']['available']}",f"- JSON Schema validation valid: {REPORT['schemaValidation']['valid']}","", "## Checks",""]
for c in REPORT['checks']: lines.append(f"- {'PASS' if c['passed'] else 'FAIL'} — {c['name']}")
if REPORT['errors']:
    lines += ["","## Errors",""]
    for e in REPORT['errors']: lines.append(f"- {e['check']}: {e['message']}")
if REPORT['warnings']:
    lines += ["","## Warnings",""]
    for w in REPORT['warnings']: lines.append(f"- {w}")
lines += ["","## Scope note","","This report validates curriculum data, schemas and internal references. It does not claim that Agent 1's engine, Agent 3's frontend or Agent 4's integrated game has been tested.",""]
(ROOT/"VALIDATION_REPORT.md").write_text("\n".join(lines),encoding="utf-8")
print(json.dumps({"status":REPORT["status"],"counts":REPORT["counts"],"errors":REPORT["errors"],"schemaValidation":REPORT["schemaValidation"]},indent=2))
sys.exit(0 if REPORT["status"]=="PASS" else 1)
