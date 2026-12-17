# Opt in with a dedicated, empty KappaLink directory in the game working directory.
# No game objects enter Marshal.dump. No reads from the receiver.
module KappaLink14
  class Row; end
  FIELDS = %w[personalID trainerID species form name level hp totalhp shinyflag eggsteps ballused status].freeze
  INSTALLED = File.basename(__dir__) == 'Mods' && File.basename(File.dirname(__dir__)) == 'patch'
  SPOOL = File.expand_path('KappaLink', INSTALLED ? File.expand_path('../..', __dir__) : Dir.pwd).freeze
  PATH = File.join(SPOOL,'live.kdl').freeze
  def self.safe_spool?
    return false unless File.directory?(SPOOL) && !File.symlink?(SPOOL)
    real = File.realpath(SPOOL)
    File::ALT_SEPARATOR ? real.casecmp?(SPOOL) : real == SPOOL
  rescue SystemCallError
    false
  end
  def self.read(obj, field)
    obj.instance_variable_get("@#{field}")
  end
  def self.put(row, key, value)
    row.instance_variable_set("@#{key}",value)
  end
  def self.copy(obj, fields)
    row = Row.new
    fields.each do |field|
      value = read(obj,field)
      raise TypeError unless [NilClass,TrueClass,FalseClass,Integer,Symbol,String].include?(value.class)
      raise RangeError if value.is_a?(String) && value.bytesize > 256
      put(row,field,value.is_a?(String) ? String.new(value) : value)
    end
    row
  end
  def self.members(list,limit)
    raise RangeError unless list.is_a?(Array) && list.size <= limit
    list.map do |p|
      next nil if p.nil?
      row = copy(p,FIELDS)
      put(row,'kdRuntime',runtime_id(p))
      put(row,'kdLineage',@labels[p]) if @labels.key?(p)
      # Ask the game's visual selectors. A modded accessor may be unavailable.
      begin
        put(row,'kdFemale',p.gender == :F) if p.respond_to?(:gender)
        shiny = p.isShiny? if p.respond_to?(:isShiny?)
        put(row,'shinyflag',shiny) if shiny.equal?(true) || shiny.equal?(false)
      rescue StandardError
        # Retain the original primitive fields.
      end
      row
    end
  end
  def self.runtime_state
    unless @runtime_trainer.equal?($Trainer)
      @runtime_trainer = $Trainer
      @labels = @pending && @pending.first.equal?($Trainer) ? @pending.last : {}.compare_by_identity
      @pending=nil
      @objects = ObjectSpace::WeakMap.new
      @object_seq = @event_seq = @sent_action = 0
      @events = []
    end
  end
  def self.runtime_id(pokemon)
    runtime_state
    @objects[pokemon] ||= (@object_seq += 1)
  end
  def self.place(pokemon)
    return nil unless pokemon && $Trainer && $PokemonStorage
    party = read($Trainer,'party')
    slot = party&.index { |p| p.equal?(pokemon) }
    return [-1,slot] if slot
    read($PokemonStorage,'boxes')&.each_with_index do |box,i|
      slot = read(box,'pokemon')&.index { |p| p.equal?(pokemon) }
      return [i,slot] if slot
    end
    nil
  end
  def self.record_action(kind,pokemon,from,to)
    return if !to || (from == to && !%w[evolved hatched].include?(kind)) || !safe_spool? || !$game_system ||
      read($game_system,'game_version').to_s != '14.0.27'
    species = read(pokemon,'species').to_s
    return unless species.match?(/\A[A-Za-z0-9_]{1,48}\z/)
    runtime_state
    @event_seq += 1
    @events << [@event_seq,(Time.now.to_f*1000).to_i,kind,species,runtime_id(pokemon),from,to]
    @events.shift while @events.size > 32
  end
  # Bind the already-loaded host method, call it exactly once, and never
  # replace its result or intercept its exceptions. All observer calls are best effort.
  def self.action_hook(owner,method,kind)
    previous = owner.instance_method(method)
    return unless previous.owner.equal?(owner)
    @wrapped ||= {}
    return if @wrapped[[owner,method]]
    is_private = owner.private_method_defined?(method)
    is_protected = owner.protected_method_defined?(method)
    owner.define_method(method) do |*args, **kwargs, &block|
      pokemon = (kind == 'storage-move' ? self[args[2],args[3]] : args.first) rescue nil
      trainer = $Trainer
      from = KappaLink14.place(pokemon) rescue nil
      before = (KappaLink14.read(pokemon,'species') if kind == 'evolved') rescue nil
      hatched = (KappaLink14.read(pokemon,'obtainMode') if kind == 'hatched') rescue nil
      result = previous.bind_call(self,*args,**kwargs,&block)
      begin
        if pokemon && trainer && trainer.equal?($Trainer)
          to = KappaLink14.place(pokemon)
          mode = KappaLink14.read(pokemon,'obtainMode')
          action = kind == 'battle-store' ? (mode == 3 ? 'caught' : mode == 5 ? 'snagged' : 'battle-stored') : kind
          eligible = case kind
          when 'storage-move' then result && from
          when 'evolved' then from && before && before != KappaLink14.read(pokemon,'species')
          when 'hatched' then from && hatched != 1 && mode == 1 && KappaLink14.read(pokemon,'timeEggHatched')
          else from.nil?
          end
          KappaLink14.record_action(action,pokemon,from,to) if eligible
        end
      rescue StandardError
        # Telemetry can fail without changing gameplay.
      end
      result
    end
    owner.send(:private,method) if is_private
    owner.send(:protected,method) if is_protected
    @wrapped[[owner,method]]=true
  rescue NameError,TypeError
    nil
  end
  # KDI1 is a private, content-addressed receipt. It contains only coordinates
  # and random labels for colliding objects. Never deserialize a sidecar.
  def self.fingerprint(path)
    begin; require 'digest/sha2'; rescue LoadError; return nil; end
    return unless path.is_a?(String) && File.file?(path) && !File.symlink?(path)
    return unless File.size(path).between?(1,67108864)
    Digest::SHA256.file(path).hexdigest
  end
  def self.positions(trainer,storage)
    out = {}.compare_by_identity
    lists = [read(trainer,'party')] + read(storage,'boxes').map { |b| read(b,'pokemon') }
    raise RangeError if lists.length > 101
    lists.each_with_index do |list,i|
      raise RangeError unless list.is_a?(Array) && list.length <= (i.zero? ? 6 : 30)
      list.each_with_index do |p,j|
        next unless p
        raise ArgumentError if out.key?(p)
        out[p] = "#{i}.#{j}"
      end
    end
    out
  end
  def self.load_labels(hash,digest)
    return unless digest && hash.is_a?(Hash) && read(hash[:system],'game_version')=='14.0.27'
    file = File.join(SPOOL,digest+'.kdi')
    return unless File.file?(file) && !File.symlink?(file) && File.size(file)<=131072
    raw = File.binread(file,131073)
    check,body = raw.split("\n",2)
    return unless body && Digest::SHA256.hexdigest(body)==check
    header,*lines = body.split("\n")
    return unless header=="KDI1 #{digest}"
    slots = positions(hash[:Trainer],hash[:PokemonStorage]).invert
    labels = {}.compare_by_identity
    lines.each do |line|
      slot,id = line.split(':',2)
      p = slots[slot]
      return unless p && !labels.key?(p) && id&.match?(/\A[0-9a-f]{32}\z/)
      labels[p] = id
    end
    return unless labels.values.uniq.size == labels.size
    @pending = [hash[:Trainer],labels]
  end
  def self.save_labels(path)
    return unless $Trainer && $PokemonStorage && read($game_system,'game_version')=='14.0.27'
    runtime_state
    slots = positions($Trainer,$PokemonStorage)
    labels = {}.compare_by_identity
    slots.keys.group_by { |p| [read(p,'personalID').to_s,read(p,'trainerID')] }.each_value do |group|
      group.each do |p|
        next unless group.size>1 || @labels.key?(p)
        labels[p] = @labels[p] || Random.urandom(16).unpack1('H*')
      end
    end
    return @labels=labels if labels.empty?
    digest = fingerprint(path)
    return unless digest
    file = File.join(SPOOL,digest+'.kdi')
    body = "KDI1 #{digest}\n"+labels.map { |p,id| "#{slots[p]}:#{id}\n" }.join
    raw = Digest::SHA256.hexdigest(body)+"\n"+body
    if File.exist?(file) || File.symlink?(file)
      # Never overwrite conflicting evidence for byte-identical snapshots.
      return @labels={}.compare_by_identity if File.symlink?(file) || !File.file?(file) || File.binread(file,131073)!=raw
    else
      tmp = file+'.'+Random.urandom(12).unpack1('H*')+'.tmp'
      created=false
      File.open(tmp,File::WRONLY|File::CREAT|File::EXCL|File::BINARY,0600) do |f|
        created=true
        f.write(raw)
        f.flush
        f.fsync
      end
      File.link(tmp,file)
    end
    @labels=labels
  ensure
    File.delete(tmp) rescue nil if tmp && created
  end
  # Scene receipts describe actions, never ownership. A successful throw
  # and the later storage callback have different meanings.
  def self.receipt(kind,p=nil,result=nil)
    return unless $Trainer && $game_system && read($game_system,'game_version')=='14.0.27' && safe_spool?
    runtime_state
    name=p && read(p,'species').to_s
    return if p && !name.match?(/\A[A-Za-z0-9_]{1,48}\z/)
    form=p && read(p,'form')
    form=nil unless form.is_a?(Integer) && form.between?(0,255)
    shiny=p && p.respond_to?(:isShiny?) ? p.isShiny?.equal?(true) : nil
    @event_seq+=1
    @events << [@event_seq,(Time.now.to_f*1000).to_i,kind,name,p && runtime_id(p),nil,nil,form,shiny,result]
    @events.shift while @events.size>32
  rescue StandardError
    nil
  end
  def self.scene_event(scene,method,args,target)
    battle=read(scene,'battle')
    case method
    when :pbStartBattle
      receipt('battle-start')
      unless read(battle,'opponent')
        read(battle,'party2').first.compact.first(2).each { |p| receipt('encounter',p) }
      end
    when :pbEndBattle
      result=args.first
      return unless result.is_a?(Integer) && result.between?(0,5)
      receipt('battle-end',nil,result)
      receipt('encounter-end',nil,result) unless read(battle,'opponent')
    when :pbThrow
      return unless target && args[1].is_a?(Integer) && args[1].between?(0,4)
      success=args[2] ? args[3] : args[1]==4
      receipt(success ? 'capture-success' : 'breakout',target)
    when :pbRelease
      receipt('released',target) if target && !place(target)
    end
  end
  def self.lifecycle(owner,method)
    previous=owner.instance_method(method)
    return unless previous.owner.equal?(owner)
    @wrapped ||= {}
    return if @wrapped[[owner,method]]
    visibility = owner.private_method_defined?(method) ? :private : (owner.protected_method_defined?(method) ? :protected : :public)
    owner.define_method(method) do |*args, **kwargs, &block|
      digest = (KappaLink14.fingerprint(args.first) if method==:pbTryLoadFile && KappaLink14.safe_spool?) rescue nil
      trainer=$Trainer
      target=nil
      begin
        if method==:pbThrow
          battler=KappaLink14.read(@battle,'battlers')[args[4]]
          target=KappaLink14.read(battler,'pokemon')
          KappaLink14.receipt('throw',target) if target
        elsif method==:pbRelease && !args[1] && @storage.equal?($PokemonStorage)
          candidate=@storage[*args[0]]
          target=candidate if candidate && KappaLink14.place(candidate)==args[0]
        end
      rescue StandardError
        target=nil
      end
      result=previous.bind_call(self,*args,**kwargs,&block)
      begin
        if KappaLink14.safe_spool?
          if method==:saveNew && result.equal?(true)
            KappaLink14.save_labels(args.first)
          elsif digest && digest==KappaLink14.fingerprint(args.first)
            KappaLink14.load_labels(@currentsave,digest)
          elsif trainer && trainer.equal?($Trainer) && method!=:pbTryLoadFile && method!=:saveNew
            KappaLink14.scene_event(self,method,args,target)
          end
        end
      rescue StandardError,LoadError
        # Unsupported filesystem or missing digest library leaves native holds intact.
      end
      result
    end
    owner.send(visibility,method)
    @wrapped[[owner,method]]=true
  rescue NameError,TypeError
    nil
  end
  def self.install_actions
    if defined?(PokeBattle_Scene)
      [:pbStartBattle,:pbThrow,:pbEndBattle].each { |m| lifecycle(PokeBattle_Scene,m) }
    end
    lifecycle(PokemonStorageScreen,:pbRelease) if defined?(PokemonStorageScreen)
    lifecycle(Object,:saveNew) if Object.private_method_defined?(:saveNew)
    lifecycle(PokemonLoad,:pbTryLoadFile) if defined?(PokemonLoad)
    action_hook(Object,:pbCarryOutEvolution,'evolved') if Object.private_method_defined?(:pbCarryOutEvolution)
    action_hook(Object,:pbHatch,'hatched') if Object.private_method_defined?(:pbHatch)
    action_hook(PokeBattle_BattleCommon,:pbBattleStorePokemonCore,'battle-store') if defined?(PokeBattle_BattleCommon)
    action_hook(PokemonStorage,:pbMove,'storage-move') if defined?(PokemonStorage)
    action_hook(Object,:pbStorePokemon,'obtained') if Object.private_method_defined?(:pbStorePokemon)
  end
  def self.sample
    now = Process.clock_gettime(Process::CLOCK_MONOTONIC)
    return if @next && now < @next
    @next = now + 1
    return unless $Trainer && $PokemonStorage && $game_system && $game_map
    return unless read($game_system,'game_version').to_s == '14.0.27'
    return unless safe_spool?
    runtime_state
    # A recorded, completed gameplay action can flush even before the next map frame.
    return unless $scene.is_a?(Scene_Map) || @event_seq > @sent_action
    trainer = copy($Trainer,%w[id secretID])
    put(trainer,'party',members(read($Trainer,'party'),6))
    badges = read($Trainer,'badges')
    if badges.is_a?(Array) && badges.size <= 128 && badges.all? { |x| x.equal?(true) || x.equal?(false) }
      put(trainer,'badges',badges.map { |b| b })
    end
    storage = Row.new
    boxes = read($PokemonStorage,'boxes')
    raise RangeError unless boxes.is_a?(Array) && boxes.size <= 100
    put(storage,'boxes',boxes.map do |box|
      row = Row.new
      put(row,'pokemon',members(read(box,'pokemon'),30))
      row
    end)
    map = read($game_map,'map_id')
    payload = Marshal.dump({'Trainer'=>trainer,'PokemonStorage'=>storage,
      'system'=>copy($game_system,%w[game_version save_count]),'map_id'=>map.is_a?(Integer) ? map : nil,
      'KappaLinkActions'=>@events})
    raise RangeError if payload.bytesize > 2097152
    stamp = (Time.now.to_f*1000).to_i
    unless @trainer.equal?($Trainer)
      @trainer = $Trainer
      @session = "#{stamp}-#{$Trainer.object_id.abs}"
      @seq = 0
    end
    return if @seq > 0 && @payload == payload && now - @sent < 3
    seq = @seq + 1
    header = "KDL1 rejuv14 roster,map,badges #{@session} #{seq} #{stamp} #{payload.bytesize}\n"
    tmp = "#{PATH}.#{@session}.#{seq}.tmp"
    created = false
    File.open(tmp,File::WRONLY|File::CREAT|File::EXCL|File::BINARY,0600) do |f|
      created = true
      f.write(header)
      f.write(payload)
    end
    File.rename(tmp,PATH)
    @seq = seq
    @payload = payload
    @sent = now
    @sent_action = @event_seq
  rescue StandardError
    @next = now + 5 if now
  ensure
    if tmp && created
      File.delete(tmp) rescue nil
    end
  end
  def self.install_hook(graphics)
    return if @hook_installed || !graphics.respond_to?(:update) || !safe_spool?
    singleton = graphics.singleton_class
    previous = graphics.method(:update)
    # A prepend + super can call back into itself when a later observer aliases
    # Graphics.update (as Discord Rich Presence does). Capture the current
    # implementation instead. Leave unfamiliar prepend chains unmodified.
    return unless previous.owner.equal?(singleton)
    singleton.define_method(:update) do |*args, **kwargs, &block|
      result = previous.call(*args, **kwargs, &block)
      begin
        KappaLink14.sample
      rescue StandardError
        # Observer failures must never replace a successful frame return.
      end
      result
    end
    @hook_installed = true
  end
end
if KappaLink14.safe_spool?
  KappaLink14.install_actions
  KappaLink14.install_hook(Graphics) if defined?(Graphics)
end
