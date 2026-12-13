// Factual modern main-series default-species type IDs only. Not a fan-game mapping.
// PokeAPI/pokeapi@8ad646541e6b13fd4a51734ea7444bfd4da224be
// Derived from pokemon.csv, pokemon_types.csv, types.csv; source/notice: pokeapi-LICENSE.txt.
const TYPES=Object.freeze(['normal','fighting','flying','poison','ground','rock','bug','ghost','steel','fire','water','grass','electric','psychic','ice','dragon','dark','fairy']);
const DATA=[
'LD LD LD J J JC K K K G G GC GD GD GD AC AC AC A A AC AC D D M M E E D D DE D D DE R R J J AR AR DC DC LD LD LD GL GL GD GD E E A A K K B B J J K K KB N N N B B B LD LD LD KD KD FE FE FE J J KN KN MI MI AC AC AC K KO D D K KO HD HD HD FE N N K K M',
'M LN LN E E B B A D D EF EF A L A K K K K K KN NR GC ON M J G A K KC KO A A K M J A FK FK FK FK FC A OC MC JC P P PC N N L L L J J J K K K A A AC AC GC GC GD GD DC KM KM M R AR R RC NC NC M M M L KR KR F K LC LC LC A L L GC KE KE N Q QC KN H',
'N N AN G GI A EC IE R R KD GI GF GB QO A A J JF OE OE KF K K OC KC IC QJ QJ KP E E A A A B B ON M J A A M J K FE FE FQ NC JC NL L L L J JB JB K KE KE Q Q A A G G GC G GD KL KL KL L LQ LQ AC AC KC KC NR NR NR GK GC L LB A A A GE GC GH A A A B B AR F A',
'A QH IR IF IF IF BN BN M M M M G G LD D D KQ KQ K K JE JE J N N A E EP EP L LQ AC PC A D FN FN KE KE K KQ EN EN FL FL FG FG K K A A H H H H LC N Q N O O OK OK OK K K K KF K P P PC IN IN IN F O I PN PN K E PC IN N L L LE J JB JB K K KI AC AC AC A AK',
'G G M M M LD LD F F FI FI G GL GC GC GC M K K L L K KE A HC HC A A H QC A A N DQ DQ IN IN F NR A AC HQ PE PE PE A B BI E E DG DQ DB DB L K K KC LO LO QO MI A EF L M J RC GC L O EC OE A NB FI H OH MH N N N IP KP JI A HP N K K Q L A NJ L L L J JB JB',
'K K K A A A A A Q Q L L J J K K N N AC AC AC M M F F F NC NC E EI A B B B K KE KE B B GL GL GL GD GD GD LR LR L L K EQ EQ EQ J J L GF GF QB QB NC H H KF KF FC FC D D Q Q A A N N N N N N KC KC O O O AL AL MC G GI LD LD KH KH K GM GM LI LI I I',
'I M M M N N HJ HJ HJ P P P O O O G G EM B B P EH EH QI QI A AC AC QC QC J GI QP QP QP GJ GJ IB FB LB C MC PJ PM EC PO KB AN GI L L LB J J JN K K KQ A AE AC JC JC G G GC JA JA R R R L L B BQ A N N IH IH IH R R R R QN QN FK FK DK DP K K MA MA FP FP FO FO R',
'BC MR FR P P P IR HL HL HL HL O O CP CP R QC PE FR NH JK LC LC LH J J JQ K K KR AC AC AC A A G GM GM B BO JC GR GR F F K DK DK E E KG KG L L LR LR DJ DJ AB AB L L L R AN B GK GK HE HE K A A FC A JP MI HR KN AP HL P PB PB MR NR LR KR N N NI NH FD GB GB M IC LI QP N',
'IR BH D DP FI JH M I I L L L J J J K K K A A C C CI G GN GN Q Q L L A A K KF M M F FJ FJ LP LP LP E E CK K K MD MD JG JG B B H H N N NR QR QR QR QA I H B ON EH R R B M OG OG F O NA MQ I I MP MO KP KO IP PH PH PH R B DP B BQ QL M P O H NL AN GF',
'EA KH BD QD RC L L LQ J J JH K K KB A A G G G GQ M MB MB A A R R LA LA LA AC F F F J JN JH M M MC MC Q Q DA DA LH LH EL EL F L LJ G GN N N RI RI RI K K CQ K K ID ID PA I FD FD H H CB O O KN K PK BH DE AN A QI EB RN LQ HR GB ME EI OK BM QC JD FM PO PO PO H IH',
'QL QO QE QJ PQ RB BP MP KP LN LP LH LH DB DN DR L IP LP JP MP FN IN A DH',
].join(' ').split(' ');
if(DATA.length!==1025||DATA.some(r=>!/^[A-R]{1,2}$/.test(r)))throw Error('Invalid bundled species reference');
export function referenceTypes(nationalDex){if(!Number.isInteger(nationalDex)||nationalDex<1||nationalDex>DATA.length)return null;return [...DATA[nationalDex-1]].map(c=>TYPES[c.charCodeAt(0)-65])}
