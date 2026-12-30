"""ShieldNet decision rule, v5: local supervised evidence, budget-scaled density weight, evidence norm, recalibrated threshold.
l1 = supervised evidence: the average of the global evidence (-log p against all of C_A) and the local evidence (-log p against the calibration flows of the
same benign traffic group, shrunk to the global evidence in small groups).
T(alpha) = ( l1^r + (w(alpha) l2)^r )^(1/r),  w(alpha) = min(1, sqrt(alpha/0.01)).  The threshold is the conformal quantile of T on C_B, so the budget holds for any choice of groups, shrinkage and weight."""
import numpy as np
from fusion import cp,cq,ev,norm,R
K,M0,A0=64,1000,.01                       # groups, shrinkage, budget at which the density branch gets full weight: see analysis_plan.md
def weight(a): return min(1.,(a/A0)**.5)
def local(sa,ga,s,g,glob,r,m0=M0):
    """sa, ga: scores and groups of C_A; s, g: flows to score; glob: their global evidence."""
    o=glob.copy()
    for k in np.unique(g):
        i=np.where(g==k)[0]; a=sa[ga==k]; n=len(a)
        if n: w=n/(n+m0); o[i]=w*ev(a,s[i],r)+(1-w)*glob[i]
    return o
def sup(glob,loc): return (glob+loc)/2
def fuse(l1,l2,a): return norm([l1,weight(a)*l2],R)
