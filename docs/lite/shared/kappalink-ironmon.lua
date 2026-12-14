-- KappaLink read-only bridge, intended for an already-running Ironmon Tracker.
-- Reference: Ironmon-Tracker 41e671124fbc1e944480adfe62fc62dac26fd5b8, Tracker.lua/Program.lua/TrackerAPI.lua.
-- This is a manually invoked export, never an automatically loaded extension.
-- Uses the existing Tracker's selected ROM mapping. Does not read enemy data or write game memory.
local function quote(s)
  s=tostring(s)
  return '"' .. s:gsub('[%z\1-\31\\"]',function(c)
    if c=='\\' then return '\\\\' elseif c=='"' then return '\\"' end
    return string.format('\\u%04x',string.byte(c))
  end) .. '"'
end
local function snapshot(version)
  assert(type(version)=='string' and #version>0 and #version<=100,'Provide exact game/ROM version or hash')
  assert(type(Tracker)=='table' and type(Tracker.getPokemon)=='function' and type(TrackerAPI)=='table' and TrackerAPI.hasGameStarted(),'Tracker game is not ready')
  assert(type(GameSettings.gamename)=='string' and GameSettings.gamename~='Unsupported Game','Unsupported game')
  local slots={}
  for i=1,6 do
    -- Third argument false is essential: default excludes eggs and may return a different slot.
    local p=Tracker.getPokemon(i,true,false)
    if not p then slots[i]='null' else
      local egg=p.isEgg==1
      local label='Egg'
      if not egg then
        local info=TrackerAPI.getPokemonInfo(p.pokemonID)
        assert(info and type(info.name)=='string' and #info.name>0,'Unmapped species; no export')
        label=info.name
        assert(type(p.level)=='number' and p.level>=1 and p.level<=100 and p.level%1==0,'Invalid level')
      end
      -- Deliberately omit personal IDs, trainer identifiers and National Dex mappings.
      -- The import is evidence only, not automatic instance reconciliation.
      slots[i]='{"slot":'..i..',"name":'..quote(label)..',"level":'..(egg and 'null' or tostring(p.level))..',"shiny":'..(not egg and p.isShiny==true and 'true' or 'false')..',"egg":'..(egg and 'true' or 'false')..'}'
    end
  end
  return '{"schema":"kappadex.observation.v1","source":"Ironmon Tracker","game":'..quote(GameSettings.gamename)..',"version":'..quote(version)..',"party":['..table.concat(slots,',')..']}'
end
return snapshot
