"""Audited threshold (v7). An analyst checks a few flows of the window itself, drawn at random after every flow has been scored.
The scores are fixed numbers when the draw is made, so the draw is the only randomness used: nothing is assumed about the traffic, its drift, its dependence, or how the detector was trained (it may have seen the window).
Rule for a budget of a false alarms per window flow: take the stratum of the a/1% highest scores (the whole window at 1%, the top tenth at 0.1%), check flows drawn at random from it until 199 are benign, at most 400,
and alarm on every flow of the stratum that scores above the second-highest benign flow checked. The expected number of false alarms is at most 2/200 of the stratum, i.e. a times the window (Proposition 4)."""
import numpy as np
RANK,NBEN,CAP,BASE=2,199,400,.01      # RANK/(NBEN+1) = BASE
def audit(s,bad,a,r,nben=NBEN,cap=CAP,rank=RANK,top=None,order=None):
    """s: scores; bad(i): verdict for flows i (True: attack); a: budget. order: flows sorted by falling score, if already known. Returns alarm mask, checked mask."""
    n=len(s); K=n if top is None and a>=BASE else int(round(n*(a/BASE if top is None else top))); o=np.lexsort((r.rand(n),-s)) if order is None else order; S=o[:K]; p=r.permutation(S)[:cap]; v=bad(p); e=np.cumsum(~v); j=int(np.searchsorted(e,nben))+1 if e[-1]>=nben else len(p); p,v=p[:j],v[:j]
    pos=np.empty(n,int); pos[o]=np.arange(n); b=np.sort(pos[p[~v]]); h=np.zeros(n,bool); h[o[:K if len(b)<rank else b[rank-1]]]=True; c=np.zeros(n,bool); c[p]=True; return h,c      # ranks with random ties stand in for scores
