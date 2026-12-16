#!/usr/bin/env python3
"""Deterministic, manually source-verified fact rubric; never fed into inference."""
import argparse,json,re
from pathlib import Path
RULES={
 'mdpi-piezometer-count':[r'\bsix\b|\b6\b'],
 'mdpi-piezometer-decline':[r'\bP03\b',r'2\.7',r'm/year|m/yr|met(?:er|re)s? per year'],
 'paper-date':[r'13',r'april|avril',r'2024'],
 'paper-method':[r'gaussian process regression'],
 'paper-north-boundary':[r'jebilet'],
 'paper-rainfall':[r'240'],
 'paper-real-boreholes':[r'168'],
 'paper-synthetic':[r'yes|synthetic'],
 'paper-pca':[r'95'],
 'paper-feature-selection':[r'minimum',r'redun.?\s*dancy',r'maximum',r'relevance'],
 'paper-evaluation':[r'mean absolute error'],
 'paper-gpr-test':[r'61\.15'],
 'paper-bivariate-software':[r'matlab'],
 'paper-bivariate-split':[r'70',r'15'],
 'paper-data-availability':[r'article',r'supplementary',r'reference'],
 'french-boundary':[r'jebilet'],
 'arabic-training':[r'168|١٦٨'],
 'exact-methods-results':[r'linear regression',r'decision tree',r'support vector',r'gaussian process regression',r'artificial neural network',r'ensemble',r'64\.37',r'49\.77',r'0\.84',r'61\.15',r'43\.59',r'0\.89',r'54\.1',r'bivariate.*72'],
}
if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('input',type=Path);p.add_argument('--out',type=Path,required=True);a=p.parse_args();d=json.loads(a.input.read_text());rows=[]
 for c in d['results']:
  text=c['response']['answer']; checks=[bool(re.search(rule,text,re.I|re.S)) for rule in RULES.get(c['id'],[])]
  passed=c['answerability_correct'] and c['citation_integrity'] and all(checks)
  rows.append({'id':c['id'],'passed':passed,'fact_checks':checks,'abstained':c['response']['abstained']})
 out={'basis':'Manually verified original-publication facts from EXPECTED_ANSWER.md and datasets/rag_evaluation.json; source integrity checked by evaluator. This limited rubric is not general semantic entailment or source-truth validation.','passed':sum(x['passed'] for x in rows),'failed':sum(not x['passed'] for x in rows),'cases':rows};a.out.write_text(json.dumps(out,indent=2));print(json.dumps(out,indent=2))
