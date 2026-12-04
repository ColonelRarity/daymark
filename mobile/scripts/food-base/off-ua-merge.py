# Step 2 of 2: turn the picked rows into pack rows and append them to off-pack.json (and update off-meta.js).
#   python3 -I mobile/scripts/food-base/off-ua-merge.py /tmp/ua-missing.jsonl mobile/public/prototype/off-pack.json mobile/public/prototype/off-meta.js [--dry]
# Rows with no calories, impossible numbers, or calories far from what the macros give are left out;
# those products stay reachable through the online barcode lookup, which shows a warning.
import sys,json,re
SRC,PACK,META=sys.argv[1],sys.argv[2],sys.argv[3]
DRY='--dry' in sys.argv
def num(v,hi):
    try: x=float(v)
    except Exception: return None
    return round(x,1) if 0<=x<=hi else None
CATS=[('alcohol',r'alcoholic|beers|wines|spirits|vodka|liqueur'),('drinks',r'beverages|waters|juices|sodas|drinks|teas|coffees|kvass'),
('dairy',r'dairies|milks|cheeses|yogurts|creams|butters|kefir|fermented-milk'),('meat',r'meats|sausages|hams|poultr|chicken|pork|beef|charcuter'),
('fish',r'seafood|fishes|fish-|canned-fish|herring|salmon|tuna'),('sweets',r'chocolate|biscuits|cakes|confectioner|candies|desserts|ice-cream|sweet-snacks|sweet-spreads|jams|honeys|wafers|cookies|pastries|sugars'),
('snacks',r'salty-snacks|chips|crisps|crackers|appetizers|popcorn|snacks'),('sauces',r'sauces|condiments|mayonnaise|ketchup|mustard|dressings|vinegars|spices'),
('nuts',r'nuts|seeds'),('fruit',r'fruits|berries|dried-fruits'),('veg',r'vegetables|legumes|mushrooms|pickles|canned-vegetables|tomatoes'),
('ready',r'meals|soups|pizzas|dumplings|sandwiches|prepared|ravioli|pelmeni|varenyky|salads'),('staples',r'cereals|pastas|breads|flours|rice|groats|oats|muesli|noodles|grains|potatoes|oils|eggs|plant-based-foods')]
NAME=[('alcohol',r'пиво|вино |горілка|коньяк|beer|wine'),('drinks',r'напій|вода |сік|нектар|квас|кола|чай |кава|компот|juice|water|drink'),
('dairy',r'молоко|кефір|йогурт|сметана|сир |сирок|вершки|масло вершк|ряжанка|творог|milk|yogurt|cheese'),('meat',r'ковбас|сосиск|шинка|курк|курин|свинин|ялович|паштет|бекон|сардельк'),
('fish',r'оселед|риба|тунець|лосось|скумбр|шпрот|кільк|ікра'),('sweets',r'шоколад|цукерк|печиво|вафл|торт|зефір|мармелад|халва|морозив|пряник|батончик|джем|варення|згущ|мед '),
('snacks',r'чіпс|сухарик|снек|попкорн|крекер'),('sauces',r'кетчуп|майонез|соус|гірчиц|аджик|приправ'),('nuts',r'горіх|насіння|арахіс|мигдаль|фісташ'),
('fruit',r'сухофрукт|родзинк|курага|чорнослив|яблук|банан'),('veg',r'огірк|томат|помідор|горошок|кукурудз|квасол|капуст|гриб|ікра кабач'),
('ready',r'вареник|пельмен|млинц|суп |борщ|каша швидк|котлет|піца|салат '),('staples',r'крупа|гречк|рис |макарон|борошн|хліб|батон|вівсян|пластівц|мюслі|олія|яйц|лаваш|спагет')]
NAME_EN=[('alcohol',r'\bbeer|\bwine|vodka|cognac|brandy|liqueur'),('drinks',r'juice|nectar|water|\bdrink|\bcola|lemonade|kvas|\btea\b|coffee|smoothie|kompot|compote'),
('dairy',r'milk|yogurt|yoghurt|kefir|cheese|(?<!ice )\bcream\b|sour cream|butter|curd|ryazhenka'),('meat',r'sausage|\bham\b|chicken|pork|beef|bacon|salami|pate\b|meat'),
('fish',r'herring|\bfish|tuna|salmon|sprat|mackerel|caviar|sardin'),('sweets',r'chocolate|candy|candies|biscuit|cookie|wafer|waffle|\bcake|zefir|marshmallow|marmalade|halva|ice cream|jam\b|honey|dessert|\bbar\b|sweets|caramel|croissant|gingerbread|tiramisu|condensed'),
('snacks',r'chips|crisps|cracker|popcorn|snack|croutons|pretzel'),('sauces',r'ketchup|mayonnaise|sauce|mustard|adjika|seasoning|dressing|vinegar'),('nuts',r'\bnuts?\b|peanut|almond|pistachio|seeds|hazelnut|walnut|cashew'),
('fruit',r'dried fruit|raisin|apricot|prune|\bdates\b|berries'),('veg',r'cucumber|tomato|peas\b|corn\b|beans|cabbage|mushroom|pickle|olives'),
('ready',r'dumpling|varenyky|pelmeni|pancake|soup|borsch|pizza|cutlet|noodle|nudeln|salad|porridge'),('staples',r'buckwheat|\brice\b|pasta|spaghetti|macaroni|flour|bread|\boats?\b|oatmeal|muesli|granola|flakes|cereal|\boil\b|eggs?\b|lavash|groats|bulgur|couscous|lentil')]
def cat(tags,name):
    tags=tags.replace('plant-based-foods-and-beverages','plant-based-foods')
    for key,pat in CATS:
        if re.search(pat,tags): return key
    low=name.lower()+' '
    for key,pat in NAME+NAME_EN:
        if re.search(pat,low): return key
    return 'other'
pack=json.load(open(PACK)); have=set(str(r[7]) for r in pack)
add=[]; skipped={'nokcal':0,'range':0,'mismatch':0,'dup':0,'name':0}
for line in open(SRC):
    r=json.loads(line); code=r['code']
    if code in have: skipped['dup']+=1; continue
    name=re.sub(r'\s+',' ',r['product_name']).strip()[:140]
    if len(name)<2 or re.fullmatch(r'[\W\d_]+',name): skipped['name']+=1; continue
    kcal=num(r['energy-kcal_100g'],100000)
    if kcal is None:
        kj=num(r['energy_100g'],400000)
        kcal=round(kj/4.184,1) if kj is not None else None
    if kcal is None: skipped['nokcal']+=1; continue
    if kcal>905: skipped['range']+=1; continue
    p,f,c=num(r['proteins_100g'],100),num(r['fat_100g'],100),num(r['carbohydrates_100g'],100)
    k=cat(r['categories_tags']+' '+r['main_category'],name)
    if None not in (p,f,c):
        if p+f+c>101: skipped['range']+=1; continue
        m=4*p+9*f+4*c
        if k!='alcohol' and abs(kcal-m)>max(80,0.5*max(kcal,m)): skipped['mismatch']+=1; continue
    q=(r['quantity'] or '').lower()
    unit='ml' if (k in ('drinks','alcohol') or re.search(r'(^|[\s\d])(ml|l|cl|мл|л)($|[\s,.;)])',q)) and not re.search(r'(^|[\s\d])(g|kg|г|кг)($|[\s,.;)])',q) else 'g'
    serving=num(r['serving_quantity'],2000)
    brand=re.sub(r'\s+',' ',(r['brands'] or '').split(',')[0]).strip()[:80]
    add.append([name,brand,k,kcal,p,f,c,code,serving if serving and serving>=5 else 100,unit]); have.add(code)
import collections
print('to add',len(add),'skipped',skipped,'by category',collections.Counter(a[2] for a in add).most_common())
print('482 codes among new:',sum(1 for a in add if a[7].startswith('482')),'| cyrillic names:',sum(1 for a in add if re.search('[а-яіїєґ]',a[0],re.I)))
import random; random.seed(3)
for a in random.sample(add,min(14,len(add))): print(a)
if not DRY:
    pack.extend(add)
    json.dump(pack,open(PACK,'w'),ensure_ascii=False,separators=(',',':'))
    open(META,'w').write('const OFF_PACK_COUNT=%d;\n'%len(pack))
    print('pack now',len(pack))
