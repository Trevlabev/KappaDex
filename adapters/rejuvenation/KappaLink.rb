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
    list.map { |p| p.nil? ? nil : copy(p,FIELDS) }
  end
  def self.sample
    now = Process.clock_gettime(Process::CLOCK_MONOTONIC)
    return if @next && now < @next
    @next = now + 1
    return unless $Trainer && $PokemonStorage && $game_system && $game_map && $scene.is_a?(Scene_Map)
    return unless read($game_system,'game_version').to_s == '14.0.27'
    return unless safe_spool?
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
      'system'=>copy($game_system,%w[game_version save_count]),'map_id'=>map.is_a?(Integer) ? map : nil})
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
KappaLink14.install_hook(Graphics) if defined?(Graphics)
