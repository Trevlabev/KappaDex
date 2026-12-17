# Independent processes use the same disposable spool. Never use a real save.
class Row
  def initialize(**fields)
    fields.each { |k,v| instance_variable_set("@#{k}",v) }
  end
end
class Scene_Map; end
module Graphics
  def self.update; :frame; end
end
def saveNew(path)
  return false if path == 'fail'
  $game_system.instance_variable_set(:@save_count,$game_system.instance_variable_get(:@save_count)+1)
  File.binwrite(path,Marshal.dump({Trainer:$Trainer,PokemonStorage:$PokemonStorage,system:$game_system}))
  true
end
class PokemonLoad
  def pbTryLoadFile(path)
    @currentsave=Marshal.load(File.binread(path))
    nil
  end
  def play(path)
    raise if pbTryLoadFile(path)
    $Trainer,$PokemonStorage,$game_system=@currentsave.values_at(:Trainer,:PokemonStorage,:system)
  end
end
Dir.mkdir('KappaLink') unless Dir.exist?('KappaLink')
require_relative 'KappaLink' unless ARGV.first=='removed'
$scene=Scene_Map.new
$game_map=Row.new(map_id:1)
if ARGV.first=='seed'
  a=Row.new(personalID:42,trainerID:4,species: :TEST,form:0,level:4,eggsteps:0,shinyflag:false)
  $Trainer=Row.new(id:5,secretID:0,party:[a,a.clone])
  $PokemonStorage=Row.new(boxes:[Row.new(pokemon:[nil,nil])])
  $game_system=Row.new(game_version:'14.0.27',save_count:0)
  raise if saveNew('fail')
  raise unless saveNew('one')
else
  PokemonLoad.new.play(ARGV[1])
  if ARGV.first=='move'
    party=$Trainer.instance_variable_get(:@party)
    original=party.shift
    original.instance_variable_set(:@species,:NEXT)
    original.instance_variable_set(:@form,2)
    $PokemonStorage.instance_variable_get(:@boxes)[0].instance_variable_get(:@pokemon)[1]=original
    raise unless saveNew('two')
  end
end
raise unless Graphics.update==:frame
raise if $Trainer.instance_variable_get(:@party).any?{|p|p.instance_variables.any?{|k|k.to_s.start_with?('@kd')}}
