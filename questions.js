/* Questions écrites comme on parle (« Quels policiers n'ai-je pas lus ? »), comprises sur l'appareil, en quatre langues.
   Aucun appel réseau, aucune intelligence artificielle : des mots reconnus, rien d'autre.
   BQ.lis(texte) rend null ou {t, g, r, o, q} :
   t : idee, oubli, tr (trésor), de (dédicacé), an (annoté), abime, ra (à racheter), carnet, retard, pret, non, cours, oui, fav, ou (« où est… ») ou '' ; g : mots du genre ; r : ce qui reste à chercher ; o : après « où est », le titre tel qu'il est écrit ; q : tourné comme une question. */
(function(){
const plat=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const Q=/^(a qui|ou|quels?|quelles?|que|quoi|qu|qui|combien|est ce|montre\w*|trouve\w*|donne\w*|where|which|what|who|whom|show|find|have i|donde|cual\w*|quien\w*|a quien\w*|muestra\w*|wo|welche\w*|was|wem|wer|zeig\w*|hab\w* ich) /;
const OU=/^(ou|where|donde|wo) (est ce que |j ai |ai je )?(est|sont|se trouvent?|range\w*|mis|is|are|did i put|esta|estan|ist|sind|steht|stehen) /;
const DEB=/^(il |elle |ils |elles )?((mon|ma|mes|le|la|les|l|un|une|my|the|mi|mis|el|los|las|mein\w*|der|die|das) )?((livres?|bouquins?|books?|libros?|buch|bucher|roman|romans) )?((de|d|du|des|by|von|del) )?/;
const T=[
['idee',/\b(conseill\w*|recommand\w*|recommend\w*|suggest\w*|recomiend\w*|empfiehl\w*|empfehl\w*|(que|quoi) lire|what (should|can|could) i read( next| now)?|what to read( next| now)?|que (leer|leo)( ahora)?|was (soll|kann|konnte) ich( jetzt| nun)? lesen|was lesen)\b/],
['oubli',/\b(oubliee?s?|forgotten|olvidad[oa]s?|vergessen\w*)\b/],
['tr',/\b(tresors?|treasures?|tesoros?|schatze?)\b/],
['de',/\b(dedicacee?s?|signed|dedicad[oa]s?|signiert\w*)\b/],
['an',/\b(annotee?s?|annotated|anotad[oa]s?)\b/],
['abime',/\b(abimee?s?|damaged|danad[oa]s?|beschadigt\w*)\b/],
['ra',/\b((a )?racheter|to (rebuy|buy again|replace)|rebuy|(para |volver a )?(recomprar)|volver a comprar|nach(zu)?kaufen)\b/],
['carnet',/\b(mes (notes|impressions|citations)|(notes?|citations?) notees?|my (notes|thoughts|quotes)|mis (notas|impresiones|citas)|meine (notizen|eindrucke|zitate))\b/],
['retard',/\b(en retard|overdue|con retraso|atrasad\w*|uberfallig\w*)\b/],
['pret',/\b(pretee?s?|prets|lent( out)?|loaned|prestad\w*|verliehen\w*|ausgeliehen\w*)\b/],
['non',/\b((pas|non|jamais|not|never|no|sin|nicht|nie)( \w+){0,2} (lue?s?|read|leido\w*|leer|gelesen\w*)|unread|ungelesen\w*|a lire|to read|por leer|zu lesen)\b/],
['cours',/\b((pas|not|nicht|no)( \w+){0,2} (finie?s?|terminee?s?|finished|terminad\w*|beendet)|commencee?s?|en cours|started|reading|empezad\w*|empece|leyendo|angefangen\w*|begonnen\w*)\b/],
['oui',/\b(lue?s?|finie?s?|terminee?s?|read|finished|leido\w*|terminad\w*|gelesen\w*|beendet)\b/],
['fav',/\b(favoris?|preferee?s?|favou?rites?|favorit[oa]?s?|lieblingsbuch\w*|favoriten)\b/]];
/* mots de la question, puis mots cherchés dans le genre de la fiche */
const G=[
[/\b(policiers?|polars?|krimis?|thrillers?|crime|policiac\w*|detective)\b/,['polic','crime','krimi','thriller','mystery','detective']],
[/\b(science fiction|sf|ciencia ficcion)\b/,['science-fiction','science fiction','ciencia ficcion']],
[/\b(fantasy|fantastique)\b/,['fantasy','fantast']],
[/\b(bd|bds|mangas?|comics?|bandes? dessinees?)\b/,['bd','manga','comic','bande dessinee','graphic']],
[/\b(biograph\w*|biograf\w*)\b/,['biogra']],
[/\b(poesies?|poemes?|poetry|poems?|poesia|poemas?|lyrik|gedichte?)\b/,['poes','poet','lyrik']],
[/\b(cuisine|cooking|cocina|kochen|kochbuch\w*|recettes?)\b/,['cuisine','cook','cocina','koch']],
[/\b(jeunesse|enfants?|children|juvenil|kinder\w*|jugend\w*)\b/,['jeunesse','juvenile','young','enfant','juvenil','jugend','kinder']],
[/\b(histoire|history|historia|geschichte)\b/,['histoire','history','historia','geschichte']],
[/\b(essais?|essays?|ensayos?)\b/,['essai','essay','ensayo','social science','philosoph']],
[/\b(romans?|novels?|novelas?|romane)\b/,['roman','fiction','novel']]];
const VIDE=new Set(('le la les l un une des du de d mon ma mes ton ta tes nos vos son sa ses ce cet cette ces c je j tu t me m moi ai as a au aux en et ou est sont n ne pas plus encore jamais deja qu que quoi qui quel quels quelle quelles combien dans chez par pour avec il elle ils elles on y '+
'livre livres bouquin bouquins ami amis bibliotheque possede chose montre trouve donne week end weekend soir ce maintenant aujourd hui demain vacances s il te plait stp est-ce actuellement '+
'my the a an i ve have has haven t not never yet already did do of by in at to which what who whom where show find me book books friend friends library are is that for next now tonight this weekend any should '+
'mi mis el los las un una unos unas he ha tengo tiene esta estan pret prets prestamos prestamo de del que cual cuales quien a al en por para no aun todavia ya libro libros amigo amigos biblioteca esta este fin semana hoy ahora noche me '+
'mein meine meinen meinem meiner der die das den dem ein eine einen ich habe hab noch nicht nie schon was wem wer welche welches welchen wo von an in zu mir buch bucher bucher freund freunde freunden bibliothek sind ist dieses wochenende heute jetzt abend soll').split(' '));
function lis(s){const p=plat(s);if(!p)return null;let x=' '+p+' ',t='',g=null;const q=Q.test(p+' ')||/\?\s*$/.test(String(s)),ote=re=>{x=x.replace(new RegExp(re.source,'g'),' ')};
 for(const[k,re]of T)if(re.test(x)){t=k;ote(re);break}
 const o=OU.test(p+' ')?p.replace(OU,'').replace(DEB,'').trim():'';
 if(!t&&o)return{t:'ou',g:null,r:mots(o),o,q:true};
 if(t||q)for(const[re,m]of G)if(re.test(x)){g=m;ote(re);ote(G[G.length-1][0]);break}/* « roman policier » : le genre précis suffit */
 if(!t&&!g&&!q)return null;if(!t&&!q)return null;
 const r=mots(x);return t||g||r?{t,g,r,o,q}:null}
const mots=x=>x.split(' ').filter(m=>m&&!VIDE.has(m)).join(' ');
window.BQ={lis,plat};
})();
