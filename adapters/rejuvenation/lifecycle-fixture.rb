# Load the action fixture after declaring the game method boundaries.
def pbCarryOutEvolution(mon, target, silent: false)
  raise ArgumentError if target == :FAIL
  return false unless silent
  mon.instance_variable_set(:@species, target)
  :finished
end
def pbHatch(mon)
  mon.instance_variable_set(:@obtainMode, 1)
  mon.instance_variable_set(:@timeEggHatched, 99)
  nil
end
require_relative 'action-fixture'
party=$Trainer.instance_variable_get(:@party)
party[0].instance_variable_set(:@personalID,'4294967295')
KappaLink14.instance_variable_set(:@events,[])
raise if pbCarryOutEvolution(party[0],:CANCEL)
begin
  pbCarryOutEvolution(party[0],:FAIL)
  raise 'swallowed error'
rescue ArgumentError
end
raise unless pbCarryOutEvolution(party[0],:NEXT,silent:true)==:finished
raise unless pbHatch(party[1]).nil?
raise unless pbHatch(party[1]).nil?
KappaLink14.instance_variable_set(:@next,nil)
Graphics.update
File.binwrite('cycle.bin',File.binread(KappaLink14::PATH))
