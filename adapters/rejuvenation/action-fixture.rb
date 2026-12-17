# Synthetic equivalents of the method boundaries in the owner's v14 source.
module Graphics
  def self.update; :frame; end
end
class Scene_Map; end
class Fixture
  def initialize(**data);data.each { |k,v| instance_variable_set("@#{k}",v) };end
end
class PokemonStorage
  def initialize
    @boxes=[Fixture.new(pokemon:Array.new(30))]
  end
  def [](box,slot);@boxes[box].instance_variable_get(:@pokemon)[slot];end
  def pbMove(box_dst,slot_dst,box_src,slot_src)
    return false unless self[box_src,slot_src]
    @boxes[box_dst].instance_variable_get(:@pokemon)[slot_dst]=self[box_src,slot_src]
    @boxes[box_src].instance_variable_get(:@pokemon)[slot_src]=nil
    true
  end
end
module PokeBattle_BattleCommon
  def pbBattleStorePokemonCore(mon)
    return false if mon.equal?($reject)
    $Trainer.instance_variable_get(:@party) << mon
    -1
  end
end
class Battle
  include PokeBattle_BattleCommon
end
def pbStorePokemon(mon)
  $Trainer.instance_variable_get(:@party) << mon
  :stored
end
def mon(i,mode=0);Fixture.new(personalID:i,trainerID:3,species: :SYNTHETIC,form:0,level:3,shinyflag:false,eggsteps:0,obtainMode:mode);end
$scene=Scene_Map.new
$game_system=Fixture.new(game_version:'14.0.27',save_count:12)
$game_map=Fixture.new(map_id:7)
$Trainer=Fixture.new(id:11,secretID:0,party:[])
$PokemonStorage=PokemonStorage.new
old=mon(91); $PokemonStorage.instance_variable_get(:@boxes)[0].instance_variable_get(:@pokemon)[3]=old
Dir.mkdir('KappaLink')
require_relative 'KappaLink'
battle=Battle.new
$reject=mon(13,3)
raise unless battle.pbBattleStorePokemonCore($reject)==false
caught=mon(22,3)
raise unless battle.pbBattleStorePokemonCore(caught)==-1
raise unless pbStorePokemon(mon(22))==:stored
raise unless $PokemonStorage.pbMove(0,9,0,3)
raise if $PokemonStorage.pbMove(0,4,0,8)
raise unless Graphics.update==:frame
File.binwrite('action-frame.bin',File.binread(KappaLink14::PATH))
