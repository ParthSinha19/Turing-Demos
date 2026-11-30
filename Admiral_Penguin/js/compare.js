/* Final comparison experience: runs all five sorts on the same colony and shows the work each one did. */
function compareMachines(){var base=shuf([1,2,3,4,5,6,7]),R=[];
function bub(a){var c=0,s=0,w=1;while(w){w=0;for(var i=0;i<a.length-1;i++){c++;if(a[i]>a[i+1]){var t=a[i];a[i]=a[i+1];a[i+1]=t;s++;w=1}}}return[c,s]}
function sel(a){var c=0,s=0;for(var i=0;i<a.length-1;i++){var m=i;for(var j=i+1;j<a.length;j++){c++;if(a[j]<a[m])m=j}if(m!==i){var t=a[i];a[i]=a[m];a[m]=t;s++}}return[c,s]}
function ins(a){var c=0,s=0;for(var i=1;i<a.length;i++){var j=i;while(j>0){c++;if(a[j-1]>a[j]){var t=a[j];a[j]=a[j-1];a[j-1]=t;s++;j--}else break}}return[c,s]}
function mrg(a){var c=0,s=0;(function ms(lo,hi){if(lo>=hi)return;var m=(lo+hi)>>1;ms(lo,m);ms(m+1,hi);var k=lo,q=m+1,md=m;while(k<=md&&q<=hi){c++;if(a[k]<a[q])k++;else{var x=a.splice(q,1)[0];a.splice(k,0,x);s++;k++;q++;md++}}})(0,a.length-1);return[c,s]}
function qck(a){var c=0,s=0;(function qs(lo,hi){if(lo>=hi)return;var p=a[hi],i=lo;for(var j=lo;j<hi;j++){c++;if(a[j]<p){var t=a[i];a[i]=a[j];a[j]=t;s++;i++}}var t2=a[i];a[i]=a[hi];a[hi]=t2;s++;qs(lo,i-1);qs(i+1,hi)})(0,a.length-1);return[c,s]}
[["Selection Sort",sel],["Bubble Sort",bub],["Insertion Sort",ins],["Merge Sort",mrg],["Quick Sort",qck]].forEach(function(x){var r=x[1](base.slice());R.push("<tr><td>"+x[0]+"</td><td>"+r[0]+"</td><td>"+r[1]+"</td></tr>")});
modal("Compare the machines","Every machine sorted the same colony: <b>"+base.join(", ")+"</b>.<table class='cmpt'><tr><th>Machine</th><th>Comparisons</th><th>Swaps or moves</th></tr>"+R.join("")+"</table>Fewer comparisons means less work. On big colonies Merge Sort and Quick Sort win by a lot. Try again for a new colony!",[["New colony","go",compareMachines],["Close",""]])}
