class PokeBattle_Scene
  def pbStartBattle(battle); @battle=battle; :started; end
  def pbThrow(*args); raise ArgumentError if args[0]==:BAD; :animation; end
  def pbEndBattle(result); result; end
end
class PokemonStorageScreen
  def pbRelease(pair,held)
    return false unless @ok
    @storage.instance_variable_get(:@boxes)[0].instance_variable_get(:@pokemon)[pair.last]=nil
    true
  end
end
require_relative 'action-fixture'
KappaLink14.instance_variable_set(:@events,[])
wild=mon(131)
wild.instance_variable_set(:@form,3)
def wild.isShiny?; true; end
battle=Fixture.new(opponent:nil,party2:[[wild]],battlers:[nil,Fixture.new(pokemon:wild)])
scene=PokeBattle_Scene.new
raise unless scene.pbStartBattle(battle)==:started
raise unless scene.pbThrow(:BALL,3,false,false,1)==:animation
scene.pbThrow(:BALL,1,true,true,1)
raise unless scene.pbEndBattle(4)==4
screen=PokemonStorageScreen.new
screen.instance_variable_set(:@storage,$PokemonStorage)
raise if screen.pbRelease([0,9],nil)
screen.instance_variable_set(:@ok,true)
raise unless screen.pbRelease([0,9],nil)
KappaLink14.instance_variable_set(:@next,nil)
Graphics.update
File.binwrite('battle.bin',File.binread(KappaLink14::PATH))
