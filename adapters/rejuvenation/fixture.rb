# Run only in a disposable working directory.
module Graphics
  def self.update; :untouched; end
end
class Fixture
  def initialize(**data)
    data.each { |k,v| instance_variable_set("@#{k}",v) }
  end
end
class Scene_Map; end
$scene = Scene_Map.new
$game_system = Fixture.new(game_version: '14.0.27', save_count: 12)
$game_map = Fixture.new(map_id: 19)
def mon(i)
  Fixture.new(personalID: i, trainerID: 123456, species: :SYNTHETIC, level: 8,
              name: "Member#{i}", hp: 8, totalhp: 20, shinyflag: false, eggsteps: 0)
end
party = [mon(1),mon(2)]
$Trainer = Fixture.new(id: 555, party: party, badges: [false,true])
boxes = (3..944).each_slice(30).map { |ids| Fixture.new(pokemon: ids.map { |i| mon(i) }) }
$PokemonStorage = Fixture.new(boxes: boxes)
if ARGV[0]
  load ARGV[0] # Installed adapter in a temporary synthetic game directory.
else
  Dir.mkdir('KappaLink')
  require_relative 'KappaLink'
end
def take(n)
  raise unless Graphics.update == :untouched
  File.binwrite("#{n}.bin", File.binread(KappaLink14::PATH))
end
take(1)
party.reverse!
party.first.instance_variable_set(:@hp,0)
party.last.instance_variable_set(:@level,9)
sleep 1.1
take(2)
$game_system.instance_variable_set(:@game_version,'14.0.28')
sleep 1.1
take(3)
raise unless File.binread('2.bin') == File.binread('3.bin')
