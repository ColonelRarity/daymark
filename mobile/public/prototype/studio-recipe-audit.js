/* Composition-aware recipe copy and presentation polish. */
(()=>{'use strict';
const fruit=new Set(['banana','apple','pear','berries','orange','peach','kiwi']);
const vegetables=new Set(['tomato','cucumber','cabbage','broccoli','carrot','onion','beet','potato','zucchini','pepper','mushroom','pumpkin','avocado','frozenveg']);
const meats=new Set(['chicken','turkey','beef','pork','mince','salmon','whitefish','shrimp']);
const names={curd:'Кисломолочний сир 5%',yogurt:'Натуральний йогурт ≈ 1,5%',milk:'Молоко 1,5%',softcheese:'Вершковий сир ≈ 21 г жиру / 100 г',sourcream:'Сметана ≈ 15%',kefir:'Кефір ≈ 3,2%'};
for(const [id,name] of Object.entries(names))if(RECIPE_INGREDIENTS[id])RECIPE_INGREDIENTS[id].name=name;
const prep=r=>{
 const ids=new Set(r.ingredients.map(x=>x.id));
 const f=[...ids].filter(x=>fruit.has(x));
 const v=[...ids].filter(x=>vegetables.has(x));
 const green=ids.has('greens');
 const parts=[];
 if(v.length)parts.push('Промий овочі зі складу й підготуй до нарізання.');
 if(f.length)parts.push('Помий свіжі фрукти, видали неїстівні частини; свіжі ягоди промий та обсуши, заморожені підготуй за інструкцією пакування.');
 if(green)parts.push('Листя салату й зелень промий та обсуши.');
 if([...ids].some(x=>meats.has(x)))parts.push('Для сирого м’яса, риби чи креветок використовуй окрему дошку та ніж.');
 return parts.join(' ');
};
for(const r of RECIPES){
 r.steps=r.steps.map(step=>step
  .replace(/Вимий овочі, фрукти та зелень зі складу\. Видали кісточки, серцевини та неїстівну шкірку; зелень обсуши\.?(?: Для сирого м’яса використовуй окремі дошку й ніж\.?)?/g,prep(r))
  .replace(/Промий зелень і очисть фрукти\.?/g,prep(r)).trim().replace(/\.+$/,''));
}
const priorArt=recipeArt;
recipeArt=(r,extra='')=>priorArt(r,extra).replace(' — згенерований варіант подачі','');
const priorModal=recipeModal;
recipeModal=(id,s=1)=>{
 priorModal(id,s);
 const body=$('modalBody');
 const caption=body.querySelector('.image-caption');if(caption)caption.remove();
 const tools=body.querySelector('.recipe-detail-tools');
 const label=tools?.querySelector('.form-label');
 const select=label?.querySelector('select');
 if(label&&select){
  const control=document.createElement('div');control.className='recipe-portion-control';
  label.setAttribute('for','recipeServings');
  label.removeChild(select);control.appendChild(select);label.after(control);
 }
};
const priorView=recipesView;
recipesView=()=>priorView().replace('Ілюстрації показують ідею страви; вигляд, склад і подача можуть відрізнятися від твоїх продуктів.','Зовнішній вигляд страви може відрізнятися від фото.');
render();
})();
