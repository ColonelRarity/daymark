#!/usr/bin/env python3
"""Add USDA public-domain foods to mobile/src/data/foods.json.

Sources, both US government works with no copyright restriction:
- SR Legacy, April 2018: ingredients and cooking methods
- FNDDS survey foods, October 2024: prepared dishes

The downloaded JSON is not stored in the repo. Pass the two file paths.
"""

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FOODS = ROOT / "src" / "data" / "foods.json"

# Longer phrases first. Values are already Ukrainian and must not contain a-z.
PHRASES = [
    ("cooked, roasted", "запікання"),
    ("cooked, broiled", "гриль"),
    ("cooked, grilled", "гриль"),
    ("cooked, fried", "смаження"),
    ("cooked, boiled", "варіння"),
    ("cooked, braised", "тушкування"),
    ("cooked, stewed", "тушкування"),
    ("cooked, baked", "випікання"),
    ("cooked, simmered", "тушкування"),
    ("as eaten", ""),
    ("fast foods", "фастфуд"),
    ("fast food", "фастфуд"),
    ("with equal volume water", "розведений водою один до одного"),
    ("with butter or margarine", "з маслом або маргарином"),
    ("with butter", "з маслом"),
    ("with margarine", "з маргарином"),
    ("with cheese sauce", "з сирним соусом"),
    ("with cheese", "з сиром"),
    ("with vegetables", "з овочами"),
    ("with sauce", "з соусом"),
    ("with meat", "з м'ясом"),
    ("with chicken", "з куркою"),
    ("with turkey", "з індичкою"),
    ("with beef", "з яловичиною"),
    ("with pork", "з свининою"),
    ("with rice", "з рисом"),
    ("with beans", "з квасолею"),
    ("with egg", "з яйцем"),
    ("with milk", "з молоком"),
    ("with cream", "з вершками"),
    ("with fruit", "з фруктами"),
    ("with nuts", "з горіхами"),
    ("with onions", "з цибулею"),
    ("with mushrooms", "з грибами"),
    ("with garlic", "з часником"),
    ("with tomato", "з помідором"),
    ("in garlic sauce", "у часниковому соусі"),
    ("english muffin", "англійський мафін"),
    ("summer squash", "кабачок"),
    ("winter squash", "гарбуз"),
    ("eye of round", "вічко огузка"),
    ("top sirloin", "верхній товстий край"),
    ("top loin", "верхня корейка"),
    ("top round", "верхній огузок"),
    ("gluten-free", "без глютену"),
    ("lowfat", "з низьким вмістом жиру"),
    ("nonfat", "знежирений"),
    ("soymilk", "соєве молоко"),
    ("soybean", "соя"),
    ("pot roast", "тушкована печеня"),
    ("pinto beans", "квасоля пінто"),
    ("lima beans", "квасоля ліма"),
    ("sesame", "кунжут"),
    ("rump", "озадок"),
    ("ribeye", "рибай"),
    ("cupcake", "капкейк"),
    ("carbonated", "газований"),
    ("cornmeal", "кукурудзяне борошно"),
    ("shortening", "кулінарний жир"),
    ("giblets", "потрухи"),
    ("sunflower", "соняшник"),
    ("cottonseed", "бавовняний"),
    ("ostrich", "страус"),
    ("deer", "оленина"),
    ("venison", "оленина"),
    ("fudge", "фадж"),
    ("peaches", "персики"),
    ("pears", "груші"),
    ("dough", "тісто"),
    ("rye", "жито"),
    ("oat", "овес"),
    ("flank", "пашина"),
    ("tender", "м'який"),
    ("flesh", "м'якоть"),
    ("uncooked", "сирий"),
    ("pasteurized", "пастеризований"),
    ("grass-fed", "трав'яної відгодівлі"),
    ("microwave", "мікрохвильовка"),
    ("separable lean and fat", "пісна частина і жир"),
    ("separable lean only", "лише пісна частина"),
    ("meat and skin", "м'ясо і шкіра"),
    ("meat and skin and breading", "м'ясо, шкіра і паніровка"),
    ("meat only", "лише м'ясо"),
    ("skinless and boneless", "без шкіри і кістки"),
    ("broilers or fryers", "бройлер"),
    ("trimmed to", "обрізаний шар жиру"),
    ("variety meats and by-products", "субпродукти"),
    ("breaded and fried", "у паніруванні, смаження"),
    ("vitamin and mineral fortified", "з вітамінами і мінералами"),
    ("with added salt", "з доданою сіллю"),
    ("without added salt", "без доданої солі"),
    ("with salt", "з сіллю"),
    ("without salt", "без солі"),
    ("low sodium", "зі зниженим вмістом натрію"),
    ("reduced sodium", "зі зниженим вмістом натрію"),
    ("no salt added", "без доданої солі"),
    ("reduced fat", "зі зниженим вмістом жиру"),
    ("low fat", "з низьким вмістом жиру"),
    ("fat free", "знежирений"),
    ("nonfat", "знежирений"),
    ("whole milk", "незбиране молоко"),
    ("skim milk", "збиране молоко"),
    ("peanut butter", "арахісова паста"),
    ("olive oil", "оливкова олія"),
    ("vegetable oil", "рослинна олія"),
    ("sunflower oil", "соняшникова олія"),
    ("canola oil", "ріпакова олія"),
    ("coconut oil", "кокосова олія"),
    ("palm kernel", "пальмоядрова олія"),
    ("sour cream", "сметана"),
    ("cream cheese", "вершковий сир"),
    ("cottage cheese", "кисломолочний сир"),
    ("ice cream", "морозиво"),
    ("milk shake", "молочний коктейль"),
    ("french fries", "картопля фрі"),
    ("french toast", "французький тост"),
    ("sweet potato", "батат"),
    ("green beans", "стручкова квасоля"),
    ("black beans", "чорна квасоля"),
    ("baked beans", "квасоля в томатному соусі"),
    ("refried beans", "смажена квасоля"),
    ("whole wheat", "цільна пшениця"),
    ("whole grain", "цільне зерно"),
    ("brown rice", "коричневий рис"),
    ("white rice", "білий рис"),
    ("fried rice", "смажений рис"),
    ("wild rice", "дикий рис"),
    ("macaroni and cheese", "макарони з сиром"),
    ("tomato-based", "на томатній основі"),
    ("soy-based", "на соєвій основі"),
    ("dark-green leafy", "темно-зелене листя"),
    ("dark-green", "темно-зелений"),
    ("ready-to-eat", "готовий до вживання"),
    ("ready-to-heat", "готовий до розігріву"),
    ("ready-to-serve", "готовий до подачі"),
    ("ready-to-feed", "готовий до вживання"),
    ("ready-to-drink", "готовий до пиття"),
    ("bone-in", "з кісткою"),
    ("lip-on", "з жировою кромкою"),
    ("no-bake", "без випікання"),
    ("non-dairy", "без молока"),
    ("pre-sweetened", "підсолоджений"),
    ("graham crackers", "крекери грем"),
    ("fruit leather", "фруктова пастила"),
    ("egg drop", "яєчний"),
    ("burrito bowl", "боул буріто"),
    ("ranch dressing", "соус ранч"),
    ("from frozen", "із замороженого"),
    ("medium crust", "середня основа"),
    ("thin crust", "тонка основа"),
    ("thick crust", "товста основа"),
    ("for use on a sandwich", "для сендвіча"),
    ("higher alcohol", "міцніше"),
    ("mixed species", "різні види"),
    ("oriental style", "азійський стиль"),
    ("new zealand", "новозеландський"),
    ("short loin", "коротка вирізка"),
    ("rib eye", "рибай"),
    ("porterhouse", "портерхаус"),
    ("t-bone", "ті-бон"),
    ("neck chops", "відбивні з шиї"),
    ("whipped toppings", "збитий топінг"),
    ("energy drink", "енергетик"),
    ("fruit juice", "фруктовий сік"),
    ("orange juice", "апельсиновий сік"),
    ("apple juice", "яблучний сік"),
    ("tomato juice", "томатний сік"),
    ("ground beef", "яловичий фарш"),
    ("ground turkey", "індичий фарш"),
    ("ground pork", "свинячий фарш"),
    ("ground lamb", "баранячий фарш"),
    ("ground chicken", "курячий фарш"),
    ("chia seeds", "насіння чіа"),
    ("sunflower seeds", "насіння соняшника"),
    ("pumpkin seeds", "насіння гарбуза"),
    ("sesame seeds", "насіння кунжуту"),
    ("flaxseed", "насіння льону"),
    ("olive", "оливка"),
    ("olives", "оливки"),
    ("and/or", "або"),
    ("with or without", "з або без"),
    ("cooked", "приготований"),
    ("roasted", "запікання"),
    ("broiled", "гриль"),
    ("grilled", "гриль"),
    ("fried", "смаження"),
    ("baked", "випікання"),
    ("boiled", "варіння"),
    ("braised", "тушкування"),
    ("stewed", "тушкування"),
    ("steamed", "на пару"),
    ("poached", "пашот"),
    ("sauteed", "обсмажування"),
    ("sautéed", "обсмажування"),
    ("smoked", "копчення"),
    ("barbecued", "барбекю"),
    ("microwaved", "мікрохвильовка"),
    ("toasted", "підсмажування"),
    ("scrambled", "яєчня"),
    ("raw", "сирий"),
    ("dried", "сушений"),
    ("dehydrated", "сушений"),
    ("canned", "консервований"),
    ("frozen", "заморожений"),
    ("drained", "зі злитою рідиною"),
    ("fresh", "свіжий"),
    ("dry", "сухий"),
    ("pickled", "маринований"),
    ("cured", "в'ялений"),
    ("breaded", "у паніруванні"),
    ("stuffed", "фарширований"),
    ("mashed", "пюре"),
    ("boneless", "без кістки"),
    ("skinless", "без шкіри"),
    ("unprepared", "неприготований"),
    ("prepared", "приготований"),
    ("unenriched", "без збагачення"),
    ("enriched", "збагачений"),
    ("fortified", "збагачений"),
    ("sweetened", "підсолоджений"),
    ("unsweetened", "без цукру"),
    ("hydrogenated", "гідрогенізований"),
    ("reconstituted", "відновлений"),
    ("condensed", "концентрований"),
    ("strained", "протертий"),
    ("separable", "відокремлюваний"),
    ("trimmed", "обрізаний"),
    ("lean", "пісний"),
    ("imported", "імпортний"),
    ("australian", "австралійський"),
    ("choice", "відбірний ґатунок"),
    ("select", "добірний ґатунок"),
    ("prime", "найвищий ґатунок"),
    ("nfs", "без уточнення"),
    ("ns", "не уточнено"),
    ("beef", "яловичина"),
    ("pork", "свинина"),
    ("lamb", "баранина"),
    ("veal", "телятина"),
    ("chicken", "курка"),
    ("turkey", "індичка"),
    ("duck", "качка"),
    ("goose", "гуска"),
    ("game", "дичина"),
    ("meat", "м'ясо"),
    ("meats", "м'ясо"),
    ("liver", "печінка"),
    ("heart", "серце"),
    ("kidney", "нирки"),
    ("tongue", "язик"),
    ("spleen", "селезінка"),
    ("tripe", "рубець"),
    ("loin", "корейка"),
    ("sirloin", "товстий край"),
    ("tenderloin", "вирізка"),
    ("rib", "ребро"),
    ("ribs", "ребра"),
    ("chuck", "лопатка"),
    ("brisket", "грудинка"),
    ("shank", "гомілка"),
    ("shoulder", "плече"),
    ("round", "огузок"),
    ("blade", "лопаткова частина"),
    ("breast", "грудка"),
    ("thigh", "стегно"),
    ("drumstick", "гомілка"),
    ("wing", "крило"),
    ("leg", "нога"),
    ("neck", "шия"),
    ("carcass", "туша"),
    ("steak", "стейк"),
    ("roast", "печеня"),
    ("chops", "відбивні"),
    ("patty", "котлета"),
    ("ground", "фарш"),
    ("bacon", "бекон"),
    ("ham", "шинка"),
    ("sausage", "ковбаса"),
    ("salami", "салямі"),
    ("pepperoni", "пепероні"),
    ("frankfurter", "сосиска"),
    ("hot dog", "хот-дог"),
    ("bologna", "ковбаса болонья"),
    ("fish", "риба"),
    ("salmon", "лосось"),
    ("tuna", "тунець"),
    ("cod", "тріска"),
    ("trout", "форель"),
    ("sardine", "сардина"),
    ("sardines", "сардини"),
    ("herring", "оселедець"),
    ("mackerel", "скумбрія"),
    ("anchovy", "анчоус"),
    ("shrimp", "креветки"),
    ("prawn", "креветки"),
    ("crab", "краб"),
    ("lobster", "лобстер"),
    ("oyster", "устриця"),
    ("mussels", "мідії"),
    ("mussel", "мідії"),
    ("scallop", "гребінець"),
    ("squid", "кальмар"),
    ("octopus", "восьминіг"),
    ("clam", "молюск"),
    ("clams", "молюски"),
    ("crustaceans", "ракоподібні"),
    ("mollusks", "молюски"),
    ("seafood", "морепродукти"),
    ("sockeye", "нерка"),
    ("pollock", "минтай"),
    ("tilapia", "тилапія"),
    ("catfish", "сом"),
    ("haddock", "пікша"),
    ("halibut", "палтус"),
    ("flounder", "камбала"),
    ("swordfish", "риба-меч"),
    ("milk", "молоко"),
    ("cheese", "сир"),
    ("cheddar", "чедер"),
    ("mozzarella", "моцарела"),
    ("parmesan", "пармезан"),
    ("provolone", "проволоне"),
    ("swiss", "швейцарський сир"),
    ("feta", "фета"),
    ("ricotta", "рікота"),
    ("brie", "брі"),
    ("gouda", "гауда"),
    ("yogurt", "йогурт"),
    ("yoghurt", "йогурт"),
    ("kefir", "кефір"),
    ("butter", "масло"),
    ("margarine", "маргарин"),
    ("cream", "вершки"),
    ("whey", "сироватка"),
    ("buttermilk", "маслянка"),
    ("egg", "яйце"),
    ("eggs", "яйця"),
    ("omelet", "омлет"),
    ("omelette", "омлет"),
    ("yolk", "жовток"),
    ("white", "білий"),
    ("bread", "хліб"),
    ("toast", "тост"),
    ("bun", "булочка"),
    ("roll", "булочка"),
    ("rolls", "булочки"),
    ("biscuit", "бісквіт"),
    ("biscuits", "бісквіти"),
    ("muffin", "мафін"),
    ("baguette", "багет"),
    ("tortilla", "тортилья"),
    ("pita", "піта"),
    ("bagel", "бейгл"),
    ("croissant", "круасан"),
    ("pancake", "млинець"),
    ("pancakes", "млинці"),
    ("waffle", "вафля"),
    ("waffles", "вафлі"),
    ("cracker", "крекер"),
    ("crackers", "крекери"),
    ("cookie", "печиво"),
    ("cookies", "печиво"),
    ("cake", "торт"),
    ("cakes", "торти"),
    ("pie", "пиріг"),
    ("pies", "пироги"),
    ("doughnut", "пончик"),
    ("donut", "пончик"),
    ("pastry", "випічка"),
    ("pastries", "випічка"),
    ("crust", "основа"),
    ("flour", "борошно"),
    ("wheat", "пшениця"),
    ("rice", "рис"),
    ("pasta", "паста"),
    ("noodles", "локшина"),
    ("noodle", "локшина"),
    ("spaghetti", "спагеті"),
    ("macaroni", "макарони"),
    ("lasagna", "лазанья"),
    ("ravioli", "равіолі"),
    ("cereal", "пластівці"),
    ("cereals", "пластівці"),
    ("oats", "овес"),
    ("oatmeal", "вівсянка"),
    ("granola", "гранола"),
    ("corn", "кукурудза"),
    ("barley", "ячмінь"),
    ("buckwheat", "гречка"),
    ("millet", "пшоно"),
    ("quinoa", "кіноа"),
    ("semolina", "манна крупа"),
    ("couscous", "кускус"),
    ("beans", "квасоля"),
    ("bean", "квасоля"),
    ("lentils", "сочевиця"),
    ("lentil", "сочевиця"),
    ("chickpeas", "нут"),
    ("chickpea", "нут"),
    ("peas", "горошок"),
    ("pea", "горошок"),
    ("soy", "соя"),
    ("tofu", "тофу"),
    ("hummus", "хумус"),
    ("falafel", "фалафель"),
    ("potato", "картопля"),
    ("potatoes", "картопля"),
    ("tomato", "помідор"),
    ("tomatoes", "помідори"),
    ("carrot", "морква"),
    ("carrots", "морква"),
    ("onion", "цибуля"),
    ("onions", "цибуля"),
    ("garlic", "часник"),
    ("cabbage", "капуста"),
    ("broccoli", "броколі"),
    ("cauliflower", "цвітна капуста"),
    ("spinach", "шпинат"),
    ("lettuce", "салат-латук"),
    ("cucumber", "огірок"),
    ("pepper", "перець"),
    ("peppers", "перець"),
    ("mushroom", "гриби"),
    ("mushrooms", "гриби"),
    ("zucchini", "цукіні"),
    ("eggplant", "баклажан"),
    ("squash", "гарбуз"),
    ("pumpkin", "гарбуз"),
    ("beet", "буряк"),
    ("beets", "буряк"),
    ("radish", "редис"),
    ("celery", "селера"),
    ("asparagus", "спаржа"),
    ("artichoke", "артишок"),
    ("leek", "цибуля-порей"),
    ("turnip", "ріпа"),
    ("kale", "кейл"),
    ("avocado", "авокадо"),
    ("olive", "оливка"),
    ("fruit", "фрукт"),
    ("fruits", "фрукти"),
    ("apple", "яблуко"),
    ("apples", "яблука"),
    ("banana", "банан"),
    ("orange", "апельсин"),
    ("lemon", "лимон"),
    ("lime", "лайм"),
    ("grape", "виноград"),
    ("grapes", "виноград"),
    ("strawberry", "полуниця"),
    ("strawberries", "полуниця"),
    ("blueberry", "лохина"),
    ("blueberries", "лохина"),
    ("raspberry", "малина"),
    ("raspberries", "малина"),
    ("blackberry", "ожина"),
    ("cherry", "вишня"),
    ("cherries", "вишня"),
    ("peach", "персик"),
    ("pear", "груша"),
    ("plum", "слива"),
    ("apricot", "абрикос"),
    ("pineapple", "ананас"),
    ("mango", "манго"),
    ("watermelon", "кавун"),
    ("melon", "диня"),
    ("kiwi", "ківі"),
    ("grapefruit", "грейпфрут"),
    ("pomegranate", "гранат"),
    ("fig", "інжир"),
    ("date", "фінік"),
    ("dates", "фініки"),
    ("raisins", "родзинки"),
    ("prune", "чорнослив"),
    ("coconut", "кокос"),
    ("nuts", "горіхи"),
    ("nut", "горіх"),
    ("seeds", "насіння"),
    ("seed", "насіння"),
    ("almond", "мигдаль"),
    ("almonds", "мигдаль"),
    ("walnut", "волоський горіх"),
    ("walnuts", "волоський горіх"),
    ("peanut", "арахіс"),
    ("peanuts", "арахіс"),
    ("cashew", "кеш'ю"),
    ("pistachio", "фісташка"),
    ("hazelnut", "лісовий горіх"),
    ("pecan", "пекан"),
    ("chestnut", "каштан"),
    ("sugar", "цукор"),
    ("honey", "мед"),
    ("syrup", "сироп"),
    ("jam", "джем"),
    ("jelly", "желе"),
    ("chocolate", "шоколад"),
    ("cocoa", "какао"),
    ("candy", "цукерка"),
    ("candies", "цукерки"),
    ("caramel", "карамель"),
    ("vanilla", "ваніль"),
    ("cinnamon", "кориця"),
    ("pudding", "пудинг"),
    ("puddings", "пудинг"),
    ("gelato", "джелато"),
    ("sherbet", "щербет"),
    ("sorbet", "сорбет"),
    ("oil", "олія"),
    ("oils", "олії"),
    ("fat", "жир"),
    ("fats", "жири"),
    ("salt", "сіль"),
    ("sauce", "соус"),
    ("sauces", "соуси"),
    ("gravy", "підлива"),
    ("dressing", "заправка"),
    ("vinegar", "оцет"),
    ("mayonnaise", "майонез"),
    ("mustard", "гірчиця"),
    ("ketchup", "кетчуп"),
    ("salsa", "сальса"),
    ("soy sauce", "соєвий соус"),
    ("pesto", "песто"),
    ("guacamole", "гуакамоле"),
    ("soup", "суп"),
    ("broth", "бульйон"),
    ("stew", "рагу"),
    ("salad", "салат"),
    ("sandwich", "сендвіч"),
    ("sandwiches", "сендвічі"),
    ("burger", "бургер"),
    ("burgers", "бургери"),
    ("hamburger", "гамбургер"),
    ("cheeseburger", "чізбургер"),
    ("pizza", "піца"),
    ("taco", "тако"),
    ("tacos", "тако"),
    ("burrito", "буріто"),
    ("burritos", "буріто"),
    ("nachos", "начос"),
    ("quesadilla", "кесадилья"),
    ("enchilada", "енчілада"),
    ("sushi", "суші"),
    ("ramen", "рамен"),
    ("curry", "карі"),
    ("stir-fry", "стир-фрай"),
    ("dumpling", "пельмень"),
    ("dumplings", "пельмені"),
    ("pie", "пиріг"),
    ("coffee", "кава"),
    ("tea", "чай"),
    ("juice", "сік"),
    ("drink", "напій"),
    ("drinks", "напої"),
    ("beverage", "напій"),
    ("beverages", "напої"),
    ("water", "вода"),
    ("soda", "газована вода"),
    ("cola", "кола"),
    ("beer", "пиво"),
    ("wine", "вино"),
    ("liquor", "міцний алкоголь"),
    ("cocktail", "коктейль"),
    ("cocktails", "коктейлі"),
    ("whiskey", "віскі"),
    ("vodka", "горілка"),
    ("rum", "ром"),
    ("gin", "джин"),
    ("cider", "сидр"),
    ("champagne", "шампанське"),
    ("alcohol", "алкоголь"),
    ("alcoholic", "алкогольний"),
    ("decaf", "без кофеїну"),
    ("decaffeinated", "без кофеїну"),
    ("snack", "снек"),
    ("snacks", "снеки"),
    ("chips", "чіпси"),
    ("pretzel", "крендель"),
    ("pretzels", "кренделі"),
    ("popcorn", "попкорн"),
    ("bar", "батончик"),
    ("mix", "суміш"),
    ("powder", "порошок"),
    ("powdered", "порошковий"),
    ("concentrate", "концентрат"),
    ("solids", "сухий залишок"),
    ("liquids", "рідина"),
    ("flavored", "з ароматом"),
    ("flavor", "смак"),
    ("plain", "звичайний"),
    ("regular", "звичайний"),
    ("original", "класичний"),
    ("light", "легкий"),
    ("diet", "дієтичний"),
    ("whole", "цілий"),
    ("green", "зелений"),
    ("red", "червоний"),
    ("yellow", "жовтий"),
    ("brown", "коричневий"),
    ("black", "чорний"),
    ("dark", "темний"),
    ("pink", "рожевий"),
    ("golden", "золотистий"),
    ("sweet", "солодкий"),
    ("sour", "кислий"),
    ("spicy", "гострий"),
    ("hot", "гарячий"),
    ("cold", "холодний"),
    ("soft", "м'який"),
    ("hard", "твердий"),
    ("thick", "густий"),
    ("thin", "тонкий"),
    ("small", "малий"),
    ("large", "великий"),
    ("medium", "середній"),
    ("extra", "додатковий"),
    ("only", "лише"),
    ("added", "додано"),
    ("without", "без"),
    ("with", ","),
    ("eaten", ""),
    ("lowfat", "з низьким вмістом жиру"),
    ("unsalted", "без солі"),
    ("salted", "солоний"),
    ("reduced", "знижений"),
    ("heated", "розігрітий"),
    ("unheated", "без розігріву"),
    ("bottled", "у пляшці"),
    ("low", "низький"),
    ("free", "без"),
    ("mature", "стиглий"),
    ("immature", "молодий"),
    ("top", "верхня частина"),
    ("bottom", "нижня частина"),
    ("center", "центральна частина"),
    ("cuts", "відруби"),
    ("cut", "відруб"),
    ("eye", "вічко"),
    ("end", "край"),
    ("half", "половина"),
    ("greens", "зелень"),
    ("based", "на основі"),
    ("meal", "страва"),
    ("high", "високий"),
    ("arm", "плече"),
    ("flavors", "смаки"),
    ("bran", "висівки"),
    ("spices", "спеції"),
    ("chop", "відбивна"),
    ("table", "столовий"),
    ("ice", "лід"),
    ("meatless", "без м'яса"),
    ("fluid", "рідкий"),
    ("ingredient", ""),
    ("multigrain", "багатозерновий"),
    ("rotisserie", "з гриля"),
    ("cooking", "кулінарний"),
    ("loaf", "батон"),
    ("back", "спина"),
    ("gluten", "глютен"),
    ("tip", "кінчик"),
    ("dip", "дип"),
    ("blend", "суміш"),
    ("sprouted", "пророщений"),
    ("kernels", "зерна"),
    ("refrigerated", "охолоджений"),
    ("sweetener", "підсолоджувач"),
    ("cranberry", "журавлина"),
    ("fillet", "філе"),
    ("filet", "філе"),
    ("simmered", "тушкування"),
    ("lunch", "обідній"),
    ("creamy", "вершковий"),
    ("classic", "класичний"),
    ("american", "американський"),
    ("skirt", "діафрагма"),
    ("double", "подвійний"),
    ("chip", "чіпс"),
    ("school", "шкільне"),
    ("pot", "горщик"),
    ("off", ""),
    ("under", ""),
    ("like", "як"),
    ("form", "форма"),
    ("nutritional", ""),
    ("plate", "тарілка"),
    ("flat", "плаский"),
    ("grain", "зерно"),
    ("winter", "зимовий"),
    ("summer", "літній"),
    ("iced", "з льодом"),
    ("baby", "дитячий"),
    ("heat", "розігрів"),
    ("cone", "ріжок"),
    ("clod", "лопатка"),
    ("acid", "кислота"),
    ("and", "і"),
    ("or", "або"),
    ("from", ","),
    ("for", ""),
    ("not", "не"),
    ("no", "без"),
    ("all", "усі"),
    ("other", "інший"),
    ("including", "включно з"),
    ("excluding", "без"),
    ("includes", "включно з"),
    ("made", "зроблений"),
    ("home", "домашній"),
    ("restaurant", "ресторан"),
    ("fast", "швидкий"),
    ("food", "їжа"),
    ("foods", "їжа"),
    ("style", "стиль"),
    ("type", "тип"),
    ("recipe", "рецепт"),
    ("composite", "збірний"),
    ("mixed", "змішаний"),
    ("pieces", "шматочки"),
    ("piece", "шматок"),
    ("sliced", "нарізаний"),
    ("slice", "скибка"),
    ("chopped", "порубаний"),
    ("diced", "кубиками"),
    ("leaves", "листя"),
    ("leafy", "листовий"),
    ("leaf", "листок"),
    ("skin", "шкіра"),
    ("bone", "кістка"),
    ("bones", "кістки"),
    ("seeded", "з насінням"),
    ("peeled", "очищений"),
    ("unpeeled", "з шкіркою"),
    ("peel", "шкірка"),
    ("core", "серцевина"),
    ("juice", "сік"),
    ("pulp", "м'якоть"),
    ("in", ","),
    ("on", ","),
    ("to", ","),
    ("from", ","),
    ("for", ""),
    ("of", ""),
    ("a", ""),
    ("an", ""),
    ("the", ""),
    ("as", "як"),
    ("by", "за"),
    ("per", "на"),
    ("than", "ніж"),
    ("equal", "порівну"),
    ("volume", "об'єм"),
    ("weight", "вага"),
    ("percent", "відсотків"),
    ("sodium", "натрій"),
    ("calcium", "кальцій"),
    ("iron", "залізо"),
    ("protein", "білок"),
    ("calorie", "калорія"),
    ("calories", "калорії"),
    ("vitamin", "вітамін"),
    ("minerals", "мінерали"),
    ("industrial", "промисловий"),
    ("commercially", "промислово"),
    ("retail", "роздрібний"),
    ("pack", "упаковка"),
    ("citrus", "цитрусовий"),
    ("tropical", "тропічний"),
    ("wild", "дикий"),
    ("farmed", "фермерський"),
    ("atlantic", "атлантичний"),
    ("pacific", "тихоокеанський"),
    ("alaska", "аляска"),
    ("native", "місцевий"),
    ("species", "вид"),
    ("grades", "ґатунки"),
    ("grade", "ґатунок"),
    ("solution", "розчин"),
    ("broth-based", "на бульйоні"),
    ("tomato sauce", "томатний соус"),
    ("cheese sauce", "сирний соус"),
    ("cream sauce", "вершковий соус"),
    ("meat sauce", "м'ясний соус"),
    ("white sauce", "білий соус"),
    ("no sauce", "без соусу"),
    ("vegetables", "овочі"),
    ("vegetable", "овоч"),
    ("poultry", "птиця"),
    ("deli", "делікатес"),
    ("cured meat", "в'ялене м'ясо"),
    ("lunch meat", "ковбасна нарізка"),
    ("spread", "паста для намазування"),
    ("topping", "топінг"),
    ("filling", "начинка"),
    ("coating", "покриття"),
    ("coated", "вкритий"),
    ("glazed", "глазурований"),
    ("frosting", "глазур"),
    ("icing", "глазур"),
    ("frosted", "з глазур'ю"),
    ("filled", "з начинкою"),
    ("plain or honey", "звичайний або з медом"),
    ("honey", "мед"),
    ("maple", "кленовий"),
    ("molasses", "меляса"),
    ("corn syrup", "кукурудзяний сироп"),
    ("high fructose", "з фруктозою"),
    ("artificial", "штучний"),
    ("natural", "натуральний"),
    ("imitation", "імітація"),
    ("substitute", "замінник"),
    ("alternative", "альтернатива"),
    ("human", "людське"),
    ("toddler", "для малюків"),
    ("junior", "для старших дітей"),
    ("infant", "для немовлят"),
    ("formula", "суміш"),
    ("stage", "етап"),
    ("dinner", "обід"),
    ("breakfast", "сніданок"),
    ("dessert", "десерт"),
    ("side", "гарнір"),
    ("entree", "основна страва"),
    ("appetizer", "закуска"),
    ("hash", "хеш"),
    ("chili", "чилі"),
    ("gumbo", "гамбо"),
    ("jambalaya", "джамбалая"),
    ("paella", "паелья"),
    ("risotto", "ризото"),
    ("gnocchi", "ньокі"),
    ("polenta", "полента"),
    ("tortellini", "тортеліні"),
    ("fettuccine", "фетучині"),
    ("penne", "пене"),
    ("linguine", "лінгвіні"),
    ("alfredo", "альфредо"),
    ("bolognese", "болоньєзе"),
    ("carbonara", "карбонара"),
    ("marinara", "маринара"),
    ("primavera", "примавера"),
    ("lo mein", "ло-мейн"),
    ("chow mein", "чау-мейн"),
    ("pad thai", "пад тай"),
    ("fried noodles", "смажена локшина"),
    ("egg roll", "весняний рулет"),
    ("spring roll", "весняний рулет"),
    ("wonton", "вонтон"),
    ("tempura", "темпура"),
    ("teriyaki", "теріякі"),
    ("miso", "місо"),
    ("kimchi", "кімчі"),
    ("sauerkraut", "квашена капуста"),
    ("pickles", "солоні огірки"),
    ("relish", "реліш"),
    ("coleslaw", "капустяний салат"),
    ("potato salad", "картопляний салат"),
    ("chicken salad", "салат з куркою"),
    ("tuna salad", "салат з тунцем"),
    ("egg salad", "салат з яйцем"),
    ("garden salad", "овочевий салат"),
    ("caesar", "цезар"),
    ("greek", "грецький"),
    ("italian", "італійський"),
    ("mexican", "мексиканський"),
    ("chinese", "китайський"),
    ("japanese", "японський"),
    ("indian", "індійський"),
    ("thai", "тайський"),
    ("korean", "корейський"),
    ("vietnamese", "в'єтнамський"),
    ("french", "французький"),
    ("spanish", "іспанський"),
    ("german", "німецький"),
    ("puerto rican", "пуерториканський"),
    ("cuban", "кубинський"),
    ("tex-mex", "текс-мекс"),
    ("asian", "азійський"),
    ("creole", "креольський"),
    ("cajun", "каджун"),
    ("barbecue", "барбекю"),
    ("bbq", "барбекю"),
    ("ketchup", "кетчуп"),
    ("mayo", "майонез"),
    ("aioli", "айолі"),
    ("tahini", "тахіні"),
    ("tzatziki", "цацикі"),
    ("sriracha", "шрірача"),
    ("tabasco", "табаско"),
    ("worcestershire", "ворчестер"),
    ("fish sauce", "рибний соус"),
    ("oyster sauce", "устричний соус"),
    ("hoisin", "хойсін"),
    ("coconut milk", "кокосове молоко"),
    ("almond milk", "мигдальне молоко"),
    ("soy milk", "соєве молоко"),
    ("rice milk", "рисове молоко"),
    ("oat milk", "вівсяне молоко"),
    ("evaporated", "згущене без цукру"),
    ("sweetened condensed", "згущене з цукром"),
    ("half and half", "вершки 10%"),
    ("heavy", "жирні"),
    ("whipping", "для збивання"),
    ("whipped", "збитий"),
    ("liquid", "рідкий"),
    ("dry", "сухий"),
    ("instant", "розчинний"),
    ("brewed", "заварений"),
    ("espresso", "еспресо"),
    ("latte", "лате"),
    ("cappuccino", "капучино"),
    ("mocha", "мока"),
    ("cocoa", "какао"),
    ("smoothie", "смузі"),
    ("shake", "коктейль"),
    ("malt", "солод"),
    ("lemonade", "лимонад"),
    ("punch", "пунш"),
    ("ade", "напій"),
    ("nectar", "нектар"),
    ("squash", "гарбуз"),
    ("cordial", "кордіал"),
    ("bitters", "бітер"),
    ("liqueur", "лікер"),
    ("brandy", "бренді"),
    ("tequila", "текіла"),
    ("vermouth", "вермут"),
    ("port", "портвейн"),
    ("sherry", "херес"),
    ("sake", "саке"),
    ("mead", "медовуха"),
    ("stout", "стаут"),
    ("ale", "ель"),
    ("lager", "лагер"),
    ("pilsner", "пільзнер"),
    ("malt beverage", "солодовий напій"),
    ("wine cooler", "винний коктейль"),
    ("cooking wine", "кулінарне вино"),
    ("rice wine", "рисове вино"),
    ("red wine", "червоне вино"),
    ("white wine", "біле вино"),
    ("rose wine", "рожеве вино"),
    ("sparkling", "ігристе"),
    ("dry wine", "сухе вино"),
    ("sweet wine", "солодке вино"),
    ("table wine", "столове вино"),
    ("dessert wine", "десертне вино"),
]

BRANDS = re.compile(
    r"mcdonald|burger king|wendy|kfc|taco bell|pizza hut|starbucks|dunkin|subway|"
    r"pillsbury|quaker|kellogg|enfamil|similac|gerber|nestle|nestlé|campbell|kraft|"
    r"oscar mayer|hormel|tostitos|doritos|cheerios|coca-cola|pepsi|gatorade|"
    r"slim-fast|slim fast|weight watchers|abbott|vault|mead johnson|gerber|"
    r"betty crocker|pillsbury|aunt jemima|eggo|pop-tarts|lunchables",
    re.I,
)

SKIP = re.compile(r"babyfood|infant formula|human milk|toddler formula", re.I)

# Sort once, longest first, and drop duplicate keys keeping the first.
_seen = set()
_ordered = []
for src, dst in PHRASES:
    key = src.lower()
    if key in _seen:
        continue
    _seen.add(key)
    _ordered.append((key, dst))
PHRASES = sorted(_ordered, key=lambda item: len(item[0]), reverse=True)
PHRASE_RE = [(re.compile(rf"(?<![a-z0-9]){re.escape(src)}(?![a-z0-9])"), dst) for src, dst in PHRASES]


def norm(value: str) -> str:
    return value.lower().replace("’", "").replace("'", "").replace("ʼ", "")


def translate(description: str) -> str | None:
    text = description.lower().replace("’", "'")
    text = re.sub(r"\([^)]*includes[^)]*\)", " ", text)
    text = re.sub(r"\([^)]*alaska native[^)]*\)", " ", text)
    text = re.sub(r"\busda\b", " ", text)
    text = re.sub(r"trimmed to [^,]+", "обрізаний шар жиру", text)
    text = re.sub(r"[A-Z]{3,}", " ", description)
    # The uppercase strip used the original; re-lower after brand-caps removal.
    text = description
    text = re.sub(r"\b[A-Z]{3,}\b", " ", text)
    text = text.lower().replace("’", "'")
    text = re.sub(r"\([^)]*includes[^)]*\)", " ", text)
    text = re.sub(r"\([^)]*alaska native[^)]*\)", " ", text)
    text = re.sub(r"\busda\b", " ", text)
    text = re.sub(r"trimmed to [^,]+", "обрізаний шар жиру", text)
    for pattern, repl in PHRASE_RE:
        text = pattern.sub(repl, text)
    outside = re.sub(r"\([^)]*\)", " ", text)
    if not re.search(r"[a-z]", outside):
        text = outside
    text = text.replace('"', " ").replace("%", " відсотків ")
    text = re.sub(r"\s+,", ",", text)
    text = re.sub(r",\s*,+", ", ", text)
    text = re.sub(r"\s+", " ", text).strip(" ,.;")
    if re.search(r"[a-z]", text):
        return None
    if len(text) < 3:
        return None
    return text[0].upper() + text[1:]


def macros(food: dict):
    kcal = protein = fat = carb = None
    for item in food.get("foodNutrients") or []:
        nutrient = item.get("nutrient") or {}
        name = (nutrient.get("name") or "").lower()
        unit = (nutrient.get("unitName") or "").lower()
        amount = item.get("amount")
        if amount is None:
            continue
        if name == "energy" and unit == "kcal":
            kcal = float(amount)
        elif name.startswith("protein") and unit == "g":
            protein = float(amount)
        elif name.startswith("total lipid") and unit == "g":
            fat = float(amount)
        elif name.startswith("carbohydrate") and unit == "g":
            carb = float(amount)
    return kcal, protein, fat, carb


def rnd(value):
    if value is None:
        return None
    return round(value, 1)


def has_word(text: str, *words: str) -> bool:
    tokens = set(re.findall(r"[a-z0-9]+(?:-[a-z0-9]+)*", text.lower()))
    for word in words:
        if word in tokens or f"{word}s" in tokens or f"{word}es" in tokens:
            return True
    return False


def category_for(description: str, usda_category: str) -> str:
    text = f"{description} {usda_category}".lower()
    cat = (usda_category or "").lower()
    desc = description.lower()
    if has_word(text, "beer", "wine", "liquor", "cocktail", "whiskey", "vodka", "alcoholic"):
        return "alcohol"
    if has_word(desc, "soup") or cat.startswith("soup"):
        return "ready"
    if has_word(cat, "mixed", "pizza", "sandwich", "burger", "burrito", "taco", "entree") or "fast food" in cat or "stir-fry" in cat or cat.startswith("restaurant"):
        return "ready"
    if has_word(cat, "coffee", "tea") or cat.startswith("water") or "soft drink" in cat or "fruit drink" in cat:
        return "drinks"
    if has_word(cat, "milk", "cheese", "yogurt") and "mixed" not in cat:
        return "dairy"
    if has_word(cat, "egg") and not has_word(cat, "sandwich", "mixed"):
        return "meat"
    if has_word(cat, "fish", "seafood", "shellfish") and "mixed" not in cat:
        return "fish"
    if has_word(cat, "nut", "seed"):
        return "nuts"
    if has_word(cat, "cookie", "brownie", "cake", "pie", "candy", "doughnut", "sweet") or "ice cream" in cat:
        return "sweets"
    if has_word(cat, "chip", "cracker", "pretzel", "snack", "popcorn"):
        return "snacks"
    if has_word(desc, "cheese") and not has_word(desc, "sandwich", "burger", "pizza", "sauce", "macaroni", "pasta", "noodle", "rice"):
        return "dairy"
    if has_word(cat, "dressing", "oil", "gravy", "sauce", "dip") and "mixed" not in cat:
        return "sauces"
    if has_word(cat, "vegetable", "potato"):
        return "veg"
    if has_word(cat, "fruit") and "drink" not in cat:
        return "fruit"
    if has_word(cat, "beef", "pork", "poultry", "lamb", "veal", "sausage", "meat", "chicken", "turkey"):
        return "meat"
    if has_word(cat, "bread", "cereal", "grain", "pasta", "rice", "bean", "legume", "baked"):
        if has_word(desc, "cookie", "cake", "pie", "brownie", "doughnut", "pastry"):
            return "sweets"
        return "staples"
    if has_word(cat, "beverage", "drink") or has_word(desc, "juice", "coffee", "tea"):
        return "drinks"
    if "dairy" in cat:
        return "dairy"
    if has_word(cat, "fat", "oil"):
        return "sauces"
    if has_word(cat, "spice", "herb"):
        return "sauces"
    if has_word(desc, "candy", "chocolate", "cookie", "cake"):
        return "sweets"
    if has_word(desc, "fish", "shrimp", "salmon", "tuna"):
        return "fish"
    if has_word(desc, "beef", "pork", "chicken", "turkey", "lamb", "egg"):
        return "meat"
    return "other"


def cuisine_for(description: str, category: str) -> str:
    if category != "ready":
        return ""
    text = description.lower()
    if any(word in text for word in ("pizza", "lasagna", "risotto", "spaghetti", "ravioli", "alfredo", "carbonara", "bolognese", "italian")):
        return "італійська кухня"
    if any(word in text for word in ("taco", "burrito", "enchilada", "quesadilla", "nacho", "mexican", "salsa")):
        return "мексиканська кухня"
    if any(word in text for word in ("sushi", "teriyaki", "miso", "ramen", "tempura")):
        return "японська кухня"
    if any(word in text for word in ("curry", "tikka", "indian", "naan", "samosa")):
        return "індійська кухня"
    if any(word in text for word in ("chow mein", "lo mein", "fried rice", "egg roll", "wonton", "chinese", "stir-fry")):
        return "китайська кухня"
    if any(word in text for word in ("pad thai", "vietnamese", "pho")):
        return "в’єтнамська кухня"
    if "borscht" in text or "borsch" in text:
        return "українська кухня"
    if "pierogi" in text or "varenyky" in text:
        return "українська кухня"
    if "pelmeni" in text:
        return "середньоєвропейська кухня"
    return ""


def valid(kcal, protein, fat, carb) -> bool:
    if kcal is None or kcal < 0 or kcal > 920:
        return False
    for value in (protein, fat, carb):
        if value is not None and (value < 0 or value > 100):
            return False
    return True


def load_foods(path: Path, key: str):
    data = json.loads(path.read_text())
    return data[key]


def convert(food: dict, prefix: str, source: str):
    description = food.get("description") or ""
    if SKIP.search(description) or BRANDS.search(description):
        return None
    kcal, protein, fat, carb = macros(food)
    if not valid(kcal, protein, fat, carb):
        return None
    name = translate(description)
    if not name:
        return None
    usda_category = ""
    cat = food.get("foodCategory") or food.get("wweiaFoodCategory") or {}
    if isinstance(cat, dict):
        usda_category = cat.get("description") or cat.get("wweiaFoodCategoryDescription") or ""
    category = category_for(description, usda_category)
    return {
        "id": f"{prefix}-{food.get('fdcId')}",
        "name": name,
        "aliases": description.lower(),
        "kcal": rnd(kcal),
        "p": rnd(protein),
        "f": rnd(fat),
        "c": rnd(carb),
        "category": category,
        "brand": source,
        "serving": 100,
        "cuisine": cuisine_for(description, category),
    }


def main():
    write = "--write" in sys.argv
    args = [arg for arg in sys.argv[1:] if arg != "--write"]
    if len(args) != 2:
        print("usage: import-usda.py SR_LEGACY.json SURVEY.json [--write]", file=sys.stderr)
        sys.exit(1)
    sys.argv = [sys.argv[0], *args]
    current = [
        item
        for item in json.loads(FOODS.read_text())
        if not str(item.get("id", "")).startswith(("usda-", "fndds-"))
    ]
    taken = {norm(item["name"]) for item in current}
    taken_ids = {item["id"] for item in current}
    added = []
    blocked = {}
    sources = [
        (Path(sys.argv[1]), "SRLegacyFoods", "usda", "USDA FoodData Central · SR Legacy"),
        (Path(sys.argv[2]), "SurveyFoods", "fndds", "USDA FoodData Central · FNDDS"),
    ]
    for path, key, prefix, source in sources:
        foods = load_foods(path, key)
        kept = 0
        for food in foods:
            description = food.get("description") or ""
            if SKIP.search(description) or BRANDS.search(description):
                continue
            item = convert(food, prefix, source)
            if item is None:
                if not SKIP.search(description) and not BRANDS.search(description):
                    kcal, protein, fat, carb = macros(food)
                    if valid(kcal, protein, fat, carb):
                        leftover = translate_debug(description)
                        for word in re.findall(r"[a-z][a-z'-]{2,}", leftover):
                            blocked[word] = blocked.get(word, 0) + 1
                continue
            key_name = norm(item["name"])
            if key_name in taken or item["id"] in taken_ids:
                continue
            taken.add(key_name)
            taken_ids.add(item["id"])
            added.append(item)
            kept += 1
        print(f"{prefix}: kept {kept} of {len(foods)}")
    print("added", len(added), "total", len(current) + len(added))
    print("BLOCKERS")
    for word, count in sorted(blocked.items(), key=lambda item: -item[1])[:80]:
        print(f"{count:5} {word}")
    print("SAMPLES")
    for item in added[:: max(1, len(added) // 24)]:
        print(f"{item['category']:10} {item['kcal']:7}  {item['name']}")
    if write:
        current.extend(added)
        FOODS.write_text(json.dumps(current, ensure_ascii=False, separators=(",", ":")))
        print("wrote", FOODS)


def translate_debug(description: str) -> str:
    text = description
    text = re.sub(r"\b[A-Z]{3,}\b", " ", text)
    text = text.lower().replace("’", "'")
    text = re.sub(r"trimmed to [^,]+", " ", text)
    for pattern, repl in PHRASE_RE:
        text = pattern.sub(" ", text)
    text = re.sub(r"\([^)]*\)", " ", text)
    return text


if __name__ == "__main__":
    main()
