# Step 1 of 2: pick Ukraine-related products with calories that off-pack.json does not have yet.
# Reads the Open Food Facts TSV export on stdin (about 1.5 GB gzipped, nothing is stored unpacked):
#   curl -sL https://static.openfoodfacts.org/data/en.openfoodfacts.org.products.csv.gz | gunzip -c \
#     | python3 -I mobile/scripts/food-base/off-ua-pick.py mobile/public/prototype/off-pack.json /tmp/ua-missing.jsonl
# "Ukraine-related" = barcode starts with 482, or sold in Ukraine, or the name has Ukrainian letters.
import sys,json,re
PACK=sys.argv[1]; OUT=sys.argv[2]
have=set(str(r[7]) for r in json.load(open(PACK)))
ukr=re.compile('[іїєґІЇЄҐ]')
stdin=sys.stdin.buffer
head=stdin.readline().decode('utf-8','replace').rstrip('\n').split('\t')
ix={k:i for i,k in enumerate(head)}
need=['code','product_name','brands','countries_en','quantity','serving_quantity','energy-kcal_100g','energy_100g','proteins_100g','fat_100g','carbohydrates_100g','alcohol_100g','categories_tags','main_category']
miss=[k for k in need if k not in ix]
print('columns',len(head),'missing',miss,flush=True)
n=kept=ua_total=0
out=open(OUT,'w')
for raw in stdin:
    n+=1
    if n%500000==0: print('rows',n,'ua-related',ua_total,'kept',kept,flush=True)
    f=raw.decode('utf-8','replace').rstrip('\n').split('\t')
    if len(f)<len(head): continue
    g=lambda k: f[ix[k]] if k in ix else ''
    code=g('code')
    if not code.isdigit() or len(code) not in (8,12,13,14): continue
    name=g('product_name').strip()
    rel=code.startswith('482') or 'Ukraine' in g('countries_en') or bool(ukr.search(name))
    if not rel: continue
    ua_total+=1
    if not name or (not g('energy-kcal_100g') and not g('energy_100g')): continue
    if code in have or code.lstrip('0') in have: continue
    kept+=1
    out.write(json.dumps({k:g(k) for k in need},ensure_ascii=False)+'\n')
out.close()
print('DONE rows',n,'ua-related',ua_total,'kept',kept,flush=True)
