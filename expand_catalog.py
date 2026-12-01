"""Build effect-presence index and additional numerical mappings using private armor descriptions + effect rows. No original descriptions are written to public data."""
import json,re,sys
from pathlib import Path
from zipfile import ZipFile
root=Path(__file__).resolve().parent
with ZipFile(sys.argv[1]) as z:
    armor=json.loads(z.read('data/armor.json')); effects={x['id']:x.get('decodedFields') or {} for x in json.loads(z.read('data/armor_effect_index.json'))}
p=json.loads((root/'data/passives.json').read_text())
# Only scope-specific effects with a single consistent positive attack-rate row per piece.
numeric=[
 ('blood_oath','Blood Oath and dynastic skill damage',r'(?:strengthens|enhances) Blood Oath and dynastic skills'),
 ('bear_communion','Bear Communion incantation damage',r'strengthens incantations of what is jokingly called "Bear Communion\.?"'),
 ('watchful_spirits','Watchful and vengeful spirit damage',r'strengthens watchful and vengeful spr[ i]*its'),
 ('crucible','Crucible incantation and knight skill damage',r'strengthens Aspects of the Crucible incantations and Crucible Knight skills'),
 ('roar','Roar art damage',r'strengthens roar arts'),
 ('causality','Causality incantation and skill damage',r'Enhances incantations and skills that harness Causality'),
 ('operatic','Elemental stone, rancorous hex and noxious mist damage',r'strengthens the attack power of elemental stones, rancorous hexes, and noxious mists'),
 ('messmer_flame','Messmer flame incantation and Fire Knight skill damage',r'(?:strengthens Messmer.s flame incantations and Fire Knight skills|enhances incantations of Messmer.s flame as well as Fire Knight skills)'),
]
for key,label,pat in numeric:
    rows=[]
    for a in armor:
        if not re.search(pat,a['description'],re.I):continue
        hits=[]
        for i in set(a['residentSpEffectIds']):
            f=effects.get(i,{})
            rates=[f.get(k,1) for k in ('physicsAttackRate','magicAttackRate','fireAttackRate','thunderAttackRate')]
            if min(rates)>1.000001 and max(rates)-min(rates)<1e-6:hits.append((i,round(rates[0],6)))
        # Multiple possible rate rows are not assumed to stack or share scope.
        if len(hits)!=1:continue
        i,rate=hits[0];rows.append((a,i,rate))
    if not rows:continue
    p['metrics'][key]={'label':label,'direction':1,'objective':True,'verification':'experimental','stacking':'multiplicative','scope':'Description-linked attack rate; activation and stacking not independently verified.'}
    for a,i,rate in rows:
        records=p['entries'].setdefault(str(a['id']),[])
        if not any(x['metric']==key for x in records):records.append({'metric':key,'rate':rate,'id':i,'source':'regulation + description','field':'physics/magic/fire/thunderAttackRate','verification':'experimental'})
    print('numeric',key,len(rows),sorted(set(r for a,i,r in rows)))
# Presence-only: scope is taken from the current description, not old wiki values.
rules=[
('discovery','Item discovery',r'Increases item discovery'),
('combat_fp','Passive FP regeneration in combat',r'increases passive FP regeneration while in combat'),
('kill_fp','FP recovery on enemy defeat',r'Restores FP upon defeating enemies'),
('kill_hp','HP recovery on enemy defeat',r'Restores HP upon defeating enemies'),
('sleep_fp','FP regeneration while affected by sleep',r'Regenerates FP while under the effects of sleep'),
('rot_hp','HP recovery while afflicted by scarlet rot',r'restores the wearer.s HP when they are afflicted by the scarlet rot'),
('near_rot_hp','HP recovery on nearby scarlet rot',r'Restores HP when anything nearby suffers from rot'),
('low_hp_regen','HP regeneration below half health',r'restores HP when HP is below half'),
('great_rune_heal','Malenia Great Rune healing',r'Increases HP restored by the effect of Malenia.s Great Rune'),
('nonflask_heal','Non-flask healing for self and allies',r'boosts healing from non-flask sources'),
('critical_bleed_heal','Healing after critical attacks or nearby blood loss',r'Critical attacks and nearby blood loss increase HP restoration'),
('frost_taken','Reduced damage from frostbite',r'Reduces the damage taken from frostbite'),
('bleed_taken','Reduced damage from blood loss',r'Reduces the damage taken from blood loss'),
('madness_taken','Reduced damage from madness',r'Reduces the damage taken from madness'),
('status_taken','Reduced incoming status buildup',r'decreases status effect buildup taken'),
('counter_taken','Counter-hit damage reduction',r'increases damage negation when vulnerable to counter damage'),
('black_flame_def','Damage negation near black flame',r'Increases damage negation when in the presence of black flame'),
('black_flame_stamina','Reduced stamina use near black flame',r'Decreases stamina consumption when in the presence of black flame'),
('perfume_def','Damage negation after perfume use',r'Increases damage negation after using perfume items'),
('perfume_poise','Poise after perfume use',r'increases poise after using perfume items'),
('perfume_fp','Reduced perfume FP cost',r'decreases the FP cost of perfume items'),
('madness_def','Damage negation near madness',r'Increases damage negation while in the vicinity of Madness'),
('giant_def','Damage negation after Giants’ Flame incantations',r"Increases damage negation after casting Giants['’] Flame incantations"),
('surrounded_def','Damage negation when surrounded',r'Increases damage negation when surrounded by enemies'),
('headshot_def','Headshot and impact damage reduction',r'Reduces damage from headshots and impacts'),
('physical_def','Physical defense (flat defense)',r'Increases physical defense'),
('elemental_def','Elemental defense (flat defense)',r'Increases elemental defense'),
('invisible_attack','Attack power while invisible',r'increases all attack power while invisible'),
('dragon_attack','Damage against dragons',r'increases damage dealt to other dragons'),
('undead_attack','Damage against Those Who Live in Death',r'increases damage dealt to Those Who Live in Death'),
('divine_attack','Damage against divine enemies',r'increases damage dealt to the divine'),
('bleed_attack','Attack power after nearby blood loss',r'raises attack power when there is blood loss nearby'),
('weapon_poise','Weapon poise damage',r'strengthens the poise attack power of weapons'),
('weapon_magic','Weapon magic attack power',r'strengthens the magic attack power of weapons'),
('weapon_lightning','Weapon lightning attack power',r'strengthens the lightning attack power of weapons'),
('weapon_fire','Weapon fire attack power',r'strengthens the fire attack power of weapons'),
('weapon_holy','Weapon holy attack power',r'strengthens the holy attack power of weapons'),
('weapon_physical','Weapon physical attack power',r'strengthens the physical attack power of weapons'),
('magic_spell_skill','Magic spell and skill attack power',r'strengthens the magic attack power of spells and skills'),
('guard_feint','Guard counter and feint damage',r'strengthens guard counters and feints'),
('guard_resist','Guard damage and status resistance',r'increases the damage and status resistance of guarding'),
('guard_status','Status resistance while guarding',r'Increases status resistance while guarding'),
('deflect','Guard stability on deflect',r'boosts guarding stability when deflecting'),
('dodge_attack','Dodge, duck and dash attack damage',r'strengthens attacks following a dodge or duck'),
('slide_swap','Damage after slide swap attacks',r'Increases damage dealt for a time after performing a slide swap attack'),
('jump_guard_holy','Holy damage of jump attacks and guard counters',r'increases the holy damage of, and slightly decreases the stamina consumption of, jump attacks and guard counters'),
('jump_guard_stamina','Reduced stamina cost of jump attacks and guard counters',r'increases the holy damage of, and slightly decreases the stamina consumption of, jump attacks and guard counters'),
('attack_stamina','Reduced stamina cost of attacks',r'decreases the stamina consumption of attacks'),
('casting_speed','Casting speed after casting',r'Increases cast speed for a short duration after casting a spell'),
('support_fp','Reduced FP cost of area healing and support incantations',r'decreases the FP cost of area healing and support incantations'),
('summon_fp','Reduced FP cost of summoning and enraging spirits',r'decreases the FP cost of summoning and enraging spirits'),
('spell_skill_fp','Spell and skill alternating FP cost reduction',r'Skill use decreases the FP cost of spells'),
('stealth','Stealth effectiveness',r'increases stealth effectiveness'),
('warcry','Warcry effectiveness',r'increases the effectiveness of warcries'),
('envoy','Envoy Horn skill potency',r'Raises the potency of Envoy Horn skills'),
('ancestral','Ancestral Infant Head potency',r'strengthens the Ancestral Infant.s Head'),
('hefty_pot','Hefty throwing pot damage',r'Boosts the power of hefty throwing pot items'),
('rakshasa','Damage dealt (with damage taken penalty)',r'Increases damage dealt to foes, but increases damage taken'),
('madness_move','Movement speed on nearby madness',r'Increases movement speed when anything nearby suffers from madness'),
('fire_knight_skill','Fire Knight skill damage',r'Enhances Fire Knight skills'),
('spirit_enrage_heal','Healing after enraging a spirit ash',r'After enraging a spirit ash, health recovery is increased'),
('spirit_enrage_fp','Reduced FP cost after enraging a spirit ash',r'After enraging a spirit ash, FP consumption is decreased'),
('spirit_enrage_stamina','Reduced stamina cost after enraging a spirit ash',r'After enraging a spirit ash, stamina consumption is decreased'),
('target_priority','Enemy target priority',r'increases target priority'),
('dual_primeval','Azur and Lusat sorcery damage',r"strengthens Lusat.s and Azur.s sorceries"),
('divine_beast_storm','Storm intensity (Divine Beast invocation)',r'Divine invocation heightens intensity of the storm'),
('bleed_buildup','Blood loss buildup inflicted',r'increases blood loss buildup received by enemies'),
('frost_buildup','Frost buildup inflicted',r'increases frost buildup received by enemies'),
('rot_buildup','Scarlet rot buildup inflicted',r'increases rot buildup received by enemies'),
('sleep_buildup','Sleep buildup inflicted',r'increasing sleep buildup received by enemies|increases sleep buildup received by enemies'),
('poison_buildup','Poison buildup inflicted',r'increases poison buildup received by enemies'),
('madness_buildup','Madness buildup inflicted',r'increases madness buildup received by enemies'),
('death_buildup','Death buildup inflicted',r'increases death buildup received by enemies'),
]
# Explicit fallback for these attack families when their rate mapping is ambiguous.
rules += [(key+'_presence',label,pat) for key,label,pat in numeric]
# Match attributes only where a description explicitly states a benefit; no guessed amounts.
for stat in ['vigor','mind','endurance','strength','dexterity','intelligence','faith','arcane']:
    rules.append(('attribute_'+stat,stat.title()+' attribute increase',r'(?:\b(?:increases?|raises?|boosts?) (?:the wearer.s |the player.s )?(?:\w+,? (?:and )?){0,2}'+stat+r'\b)'))
# Correct overly broad attribute matching by limiting to short effect phrases or explicit individual known items.
entries={}; metrics={}
for key,label,pat in rules:
    ids=[]
    for a in armor:
        if not re.search(pat,a['description'],re.I) and not (key in ('attribute_strength','attribute_dexterity') and 'Divine invocation heightens intensity of the storm alongside strength and dexterity' in a['description']):continue
        if key.endswith('_presence'):
            base=key[:-9]; matches=[x for x in armor if re.search(pat,x['description'],re.I)]
            if all(any(v['metric']==base for v in p['entries'].get(str(x['id']),[])) for x in matches):continue
        if key.startswith('attribute_'):
            stat=key[10:]
            if not (stat in ('strength','dexterity') and 'Divine invocation heightens intensity of the storm alongside strength and dexterity' in a['description']) and not re.search(r'\b(?:increases?|raises?|boosts?)\s+(?:'+stat+r'\b|(?:intelligence|faith|arcane|strength|dexterity|vigor|mind|endurance)(?:,?\s+(?:and\s+)?(?:intelligence|faith|arcane|strength|dexterity|vigor|mind|endurance)){1,3})',a['description'],re.I):continue
        ids.append(a['id']);entries.setdefault(str(a['id']),[]).append(key)
    if ids:metrics[key]={'label':label,'pieces':len(ids),'source':'2.3.10.1 item description; presence only'}
    print('presence',key,len(ids))
cat={'metrics':metrics,'entries':entries,'source':'Reforged 2.3.10.1 extracted English item descriptions; scope only, no numerical claims.'}
p['coverage']['counts']={k:sum(any(r['metric']==k for r in records) for records in p['entries'].values()) for k in p['metrics']};p['coverage']['pieces']=len(p['entries']);p['coverage']['objectives']=sum(m.get('objective') is not False for m in p['metrics'].values())
(root/'data/passives.json').write_text(json.dumps(p,indent=2)+'\n');(root/'passives-data.js').write_text('window.ARMOR_PASSIVES='+json.dumps(p,separators=(',',':'))+';\n')
(root/'data/passive-catalog.json').write_text(json.dumps(cat,indent=2)+'\n');(root/'passive-catalog.js').write_text('window.ARMOR_PASSIVE_CATALOG='+json.dumps(cat,separators=(',',':'))+';\n')
print('coverage',p['coverage'],'presence',len(metrics),len(entries))
