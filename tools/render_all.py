import sys
from multiprocessing import Pool
from anatomy import render
from library import EXERCISES
def job(i):
    e = EXERCISES[i]; render(e, 'out'); return e['id']
if __name__ == '__main__':
    with Pool(6) as p:
        for r in p.imap_unordered(job, range(len(EXERCISES))): print('done', r, flush=True)
