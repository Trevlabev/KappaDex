# Synthetic alias/redefine pattern used by frame observers; no game code included.
module Graphics
  def self.update(value, flag:, &block)
    $calls << :graphics
    raise ArgumentError, 'host frame failed' if value == :fail
    [value, flag, block.call]
  end
end
def install_discord_fixture
  class << Graphics
    alias_method :discord_original_update, :update
    def update(*args, **kwargs, &block)
      $calls << :discord
      discord_original_update(*args, **kwargs, &block)
    end
  end
end
Dir.mkdir('KappaLink')
$calls = []
install_discord_fixture if ARGV.fetch(0) == 'before'
require_relative 'KappaLink'
install_discord_fixture if ARGV.fetch(0) == 'after'
class << KappaLink14
  def sample
    $calls << :sample
    raise IOError, 'observer failed' if $break_observer
  end
end
$break_observer = true
raise 'frame return changed' unless Graphics.update(12, flag: true) { 42 } == [12, true, 42]
raise "incorrect frame call chain: #{$calls.inspect}" unless $calls == [:discord, :graphics, :sample]
$calls.clear
begin
  Graphics.update(:fail, flag: false) { 0 }
  raise 'host failure swallowed'
rescue ArgumentError => e
  raise unless e.message == 'host frame failed'
end
raise "sample ran after failed host frame: #{$calls.inspect}" unless $calls == [:discord, :graphics]
