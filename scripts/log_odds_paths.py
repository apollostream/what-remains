"""Draws screenshots/log-odds-paths.png: each possibility of the used-car example, in decibans, clue by clue.
Numbers are those of video/feature/truth/facts.mjs. Needs matplotlib."""
import math, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
pri=[.55,.20,.15,.10]; L=[[.20,.60,.55,.60],[.70,.35,.40,.25],[.08,.60,.50,.45]]
names=['Sound car','Known fault','Hidden damage','Something else']; col=['#257de0','#f47230','#00b894','#f2a600']
db=lambda p:10*math.log10(p/(1-p))
P=[pri]; p=pri
for l in L:
    w=[a*b for a,b in zip(p,l)]; z=sum(w); p=[x/z for x in w]; P.append(p)
for k in range(4): print(names[k],[round(db(s[k]),2) for s in P],'total',round(db(P[3][k])-db(P[0][k]),2), 'steps',[round(db(P[i+1][k])-db(P[i][k]),1) for i in range(3)])
fig,ax=plt.subplots(figsize=(9,5.4),dpi=150)
x=[0,1,2,3]
ax.axhline(0,color='#c6cbc3',lw=1); ax.plot([-.3,5.6],[db(.85)]*2,color='#454c54',lw=1,ls=(0,(4,3)))
ax.text(5.53,db(.85)+.45,'the bar',va='center',ha='right',fontsize=9,color='#454c54')
yw=[-db(s[0]) for s in P]
ax.plot(x,yw,color='#14171b',lw=1.3,ls=(0,(1,2)),marker='o',ms=4,zorder=2); ax.text(3.08,yw[3]+.1,'Walk away (all 3 faults)  89%, '+f'{yw[3]-yw[0]:+.1f} dB',color='#14171b',va='center',fontsize=9.5,fontweight='bold'); ax.text(-0.08,yw[0]-.9,'45%',color='#14171b',va='center',ha='right',fontsize=9)
off={0:(0,0),1:(0,0),2:(0,0),3:(0,0)}
for k in range(4):
    y=[db(s[k]) for s in P]
    ax.plot(x,y,color=col[k],lw=2.2,marker='o',ms=6,zorder=3)
    tot=y[3]-y[0]
    ax.text(3.08,y[3]+(0.35 if k==3 else -0.45 if k==0 else 0),f'{names[k]}  {P[3][k]*100:.0f}%, '+f'{tot:+.1f} dB'.replace('-','−'),color=col[k],va='center',fontsize=9.5,fontweight='bold')
    ax.text(-0.08,y[0]+(.5 if k==0 else 0),f'{P[0][k]*100:.0f}%',color=col[k],va='center',ha='right',fontsize=9)
    for i in range(3):
        d=y[i+1]-y[i]; pos={(0,2):(2.04,-2.9),(2,2):(2.28,-6.15)}.get((k,i),(i+.5,(y[i]+y[i+1])/2+(.6 if k==1 else .75 if k==0 else -.75))); ax.text(pos[0],pos[1],f'{d:+.1f}'.replace('-','−'),color=col[k],ha='center',va='center',fontsize=8.5)
ax.set_xticks(x); ax.set_xticklabels(['Before\nany clue','The price','The folder','The mechanic'],fontsize=10)
ax.set_xlim(-.45,5.6); ax.set_ylim(-11.5,10.8)
ax.set_ylabel('Belief, in decibans, dB (10 log₁₀ odds)',fontsize=10)
ax.set_yticks([-10,-5,0,5]); 
ax.spines['top'].set_visible(False)
r=ax.twinx(); r.set_ylim(ax.get_ylim()); pt=[.10,.15,.25,.50,.75,.85,.90]; r.set_yticks([db(p) for p in pt]); r.set_yticklabels([f'{p*100:.0f}%' for p in pt],fontsize=9.5); r.set_ylabel('Belief, as a probability',fontsize=10); r.spines['top'].set_visible(False)
for lab in r.get_yticklabels():
    if lab.get_text()=='85%': lab.set_fontweight('bold')
ax.set_title('Each possibility\'s path through the evidence. Each step is that clue\'s weight of evidence.\nAt the end of each path: belief now, and the total weight of evidence.',fontsize=10.5,loc='left',pad=12)
fig.tight_layout(); import os; fig.savefig(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','screenshots','log-odds-paths.png'))
