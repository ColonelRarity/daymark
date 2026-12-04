# Step 1 of 2 for the barcode index: pick every Open Food Facts product that has a barcode, a name
# and calories. Reads the TSV export on stdin (about 1.5 GB gzipped, nothing is stored unpacked):
#   curl -sL https://static.openfoodfacts.org/data/en.openfoodfacts.org.products.csv.gz | gunzip -c \
#     | python3 -I mobile/scripts/food-base/off-wide-pick.py /tmp/off-wide.jsonl
# Step 2 is off-codes-build.py, which chooses the regions and writes the small per-code files.
import sys,json
OUT=sys.argv[1]
stdin=sys.stdin.buffer
head=stdin.readline().decode('utf-8','replace').rstrip('\n').split('\t')
ix={k:i for i,k in enumerate(head)}
need=['code','product_name','brands','countries_en','quantity','serving_quantity','energy-kcal_100g','energy_100g','proteins_100g','fat_100g','carbohydrates_100g','alcohol_100g','categories_tags','main_category','unique_scans_n','completeness','last_modified_t']
print('columns',len(head),'missing',[k for k in need if k not in ix],flush=True)
n=kept=0
out=open(OUT,'w')
for raw in stdin:
    n+=1
    if n%500000==0: print('rows',n,'kept',kept,flush=True)
    f=raw.decode('utf-8','replace').rstrip('\n').split('\t')
    if len(f)<len(head): continue
    g=lambda k: f[ix[k]] if k in ix else ''
    code=g('code')
    if not code.isdigit() or len(code) not in (8,12,13,14): continue
    if not g('product_name').strip() or (not g('energy-kcal_100g') and not g('energy_100g')): continue
    kept+=1
    out.write(json.dumps([g(k) for k in need],ensure_ascii=False)+'\n')
out.close()
print('DONE rows',n,'kept',kept,flush=True)
