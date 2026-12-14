import {writeFileSync} from 'node:fs'
const response = await fetch('https://api.github.com/graphql', {
  method:'POST',
  headers:{Authorization:'Bearer '+process.env.GH_TOKEN,'Content-Type':'application/json'},
  body:JSON.stringify({query:`query { user(login:"Berkhz") { contributionsCollection {
    totalCommitContributions totalPullRequestContributions totalIssuesContributions totalPullRequestReviewContributions
    contributionCalendar { totalContributions weeks { contributionDays { date weekday contributionCount contributionLevel } } }
  } } }`})
})
const json = await response.json()
if (!response.ok || json.errors) throw Error(JSON.stringify(json.errors || response.status))
const c = json.data.user.contributionsCollection
const {weeks,totalContributions} = c.contributionCalendar
const days = weeks.flatMap((w,i)=>w.contributionDays.map(d=>({...d,x:32+i*17,y:132+d.weekday*17})))
if(days.length < 360 || !totalContributions) throw Error('Incomplete calendar')
let streak=0, best=0
for(const day of days) {
  streak=day.contributionCount ? streak+1 : 0
  best=Math.max(best,streak)
}
const stats = [['Contribuições',totalContributions],['Commits',c.totalCommitContributions],['Pull requests',c.totalPullRequestContributions],['Reviews',c.totalPullRequestReviewContributions],['Maior sequência',best+' dias']]
const colors={NONE:'#1c2840',FIRST_QUARTILE:'#214762',SECOND_QUARTILE:'#207e92',THIRD_QUARTILE:'#21b9b4',FOURTH_QUARTILE:'#62f5ce'}
// Visit active cells in alternating column order, moving one square at a time.
const targets=days.filter(d=>d.contributionCount).sort((a,b)=>a.x-b.x || ((a.x-32)/17%2 ? b.y-a.y : a.y-b.y))
const route=[[15,115]]
for (const d of targets) {
  let [x,y]=route.at(-1)
  while(y!==d.y) route.push([x,y+=17*Math.sign(d.y-y)])
  while(x!==d.x) route.push([x+=17*Math.sign(d.x-x),y])
  d.step=route.length-1
}
let [x,y]=route.at(-1)
while(x<948) route.push([x+=17,y])
const duration=Math.max(14,route.length*.095)
const path='M'+route.join(' L')
const date=d=>d.date.split('-').reverse().join('/')
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="960" height="298" viewBox="0 0 960 298">
<title>Atividade de Berkhz · ${date(days[0])} a ${date(days.at(-1))}</title>
<rect width="960" height="298" rx="18" fill="#0c1426"/>
<g font-family="Arial,sans-serif" fill="#eff6ff">
${stats.map(([label,n],i)=>`<text x="${28+i*186}" y="49" font-size="30" font-weight="bold">${n}</text><text x="${28+i*186}" y="74" font-size="16" fill="#afc2da">${label}</text>`).join('')}
<path d="M26 96H934" stroke="#293750"/>
${days.map(d=>`<rect x="${d.x-6.5}" y="${d.y-6.5}" width="13" height="13" rx="3" fill="${colors[d.contributionLevel]}">${d.step ? `<animate attributeName="fill" values="${colors[d.contributionLevel]};#1c2840;${colors[d.contributionLevel]}" keyTimes="0;${d.step/(route.length-1)*.94};0.98" calcMode="discrete" dur="${duration}s" repeatCount="indefinite"/>`:''}</rect>`).join('')}
${Array.from({length:8},(_,i)=>`<g><g><rect x="-7" y="-7" width="14" height="14" rx="5" fill="${i===7?'#fef3c7':'#ffae57'}" opacity="${.3+i*.1}"/>${i===7?'<circle cx="3" cy="-3" r="1.6"/><circle cx="3" cy="3" r="1.6"/>':''}<animateMotion path="${path}" rotate="auto" dur="${duration}s" begin="${(7-i)*duration/route.length}s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.94;1"/></g></g>`).join('')}
<text x="26" y="276" fill="#afc2da" font-size="15">${date(days[0])} — ${date(days.at(-1))}</text>
<text x="934" text-anchor="end" y="276" fill="#62f5ce" font-size="15">${days.filter(d=>d.contributionCount).length} dias ativos</text>
</g></svg>`
writeFileSync('dist/activity.svg',svg)
