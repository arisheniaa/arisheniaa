#!/usr/bin/env python3
"""Счетчик arisheniaa.ru/2027: раз в минуту читает журнал Caddy и обновляет stat.json.

Страница сама стучится в /2027/hit.txt?visit, ?visit&new и ?open=N. IP-адреса
не сохраняются, копятся только суммы. Главная копия лежит в stat/, на сайт
кладется ее копия: build.sh стирает лишнее в site/root, через минуту она вернется.
"""
import json, os, re, subprocess, sys, time
from datetime import datetime, timedelta, timezone

ROOT = os.environ.get('STAT_ROOT', '/opt/arisheniaa-site')
MAIN, PUBLIC = f'{ROOT}/stat/counts.json', f'{ROOT}/site/root/2027/stat.json'
MSK, CARDS = timezone(timedelta(hours=3)), 200


def save(path, data):
    with open(path + '.tmp', 'w') as f:
        json.dump(data, f)
    os.chmod(path + '.tmp', 0o644)
    os.replace(path + '.tmp', path)


def lines(since):
    if os.environ.get('STAT_LOG'):
        return open(os.environ['STAT_LOG'], encoding='utf8')
    r = subprocess.run(['docker', 'logs', '--since', str(int(since) - 5), 'arisheniaa-site'],
                       stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, errors='replace', timeout=50)
    if r.returncode:
        sys.exit('журнал недоступен: ' + r.stdout[-300:])
    return r.stdout.splitlines()


try:
    with open(MAIN) as f:
        s = json.load(f)
except FileNotFoundError:
    s = {'last': time.time() - 60, 'visit': 0, 'new': 0, 'open': 0, 'days': {}, 'cards': {}}

# окно (last; until]: последние 5 секунд ждут следующего раза, поэтому ничего не считается дважды
until = time.time() - 5
for line in lines(s['last']):
    if '/2027/hit.txt?' not in line:
        continue
    try:
        x = json.loads(line)
        ts, q = float(x['ts']), x['request']
        uri = q['uri']
    except (ValueError, KeyError, TypeError):
        continue
    if not s['last'] < ts <= until or q.get('method') != 'GET' or x.get('status') != 200:
        continue
    m = re.fullmatch(r'/2027/hit\.txt\?(?:(visit)(&new)?|open=(\d{1,3}))', uri)
    if not m or (m[3] and not 1 <= int(m[3]) <= CARDS):
        continue
    day = s['days'].setdefault(datetime.fromtimestamp(ts, MSK).strftime('%Y-%m-%d'), {'visit': 0, 'new': 0, 'open': 0})
    for k, on in (('visit', m[1]), ('new', m[2]), ('open', m[3])):
        if on:
            s[k] += 1
            day[k] += 1
    if m[3]:
        n = str(int(m[3]))
        s['cards'][n] = s['cards'].get(n, 0) + 1
s['last'] = until
save(MAIN, s)
if os.path.isdir(os.path.dirname(PUBLIC)):
    save(PUBLIC, {k: v for k, v in s.items() if k != 'last'})
