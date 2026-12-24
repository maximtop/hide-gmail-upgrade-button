# frozen_string_literal: true

# Runs the packaging script of the package-extension action on small made-up builds.

require 'fileutils'
require 'json'
require 'open3'
require 'tmpdir'
require 'yaml'

VERSION = '1.2.3'
ACTION = YAML.safe_load(File.read(File.join(__dir__, '..', 'actions', 'package-extension', 'action.yml')))
SCRIPT = ACTION.fetch('runs').fetch('steps').find { |step| step['run'] }.fetch('run')

SERVICE_WORKER = { 'service_worker' => 'background.js' }.freeze
EVENT_PAGE = { 'scripts' => ['background.js'] }.freeze
GECKO = { 'browser_specific_settings' => { 'gecko' => { 'id' => 'test@example.test' } } }.freeze
BUILDS = {
  'chrome' => { 'background' => SERVICE_WORKER },
  'edge' => { 'background' => SERVICE_WORKER },
  'firefox' => { 'background' => EVENT_PAGE }.merge(GECKO),
  'safari' => { 'background' => EVENT_PAGE }
}.freeze

def check(message, condition)
  raise message unless condition
end

def run!(*command, chdir:)
  output, status = Open3.capture2e(*command, chdir: chdir)
  check("#{command.join(' ')}: #{output}", status.success?)
end

def write(file, content)
  FileUtils.mkdir_p(File.dirname(file))
  File.write(file, content)
end

def pack(root, browser, fields, locales)
  source = File.join(root, 'unpacked', browser)
  manifest = { 'manifest_version' => 3, 'version' => VERSION, 'default_locale' => 'en' }.merge(fields)
  write(File.join(source, 'manifest.json'), JSON.generate(manifest))
  write(File.join(source, 'background.js'), '// background')
  locales.each { |locale| write(File.join(source, '_locales', locale, 'messages.json'), '{"name":{"message":"Test"}}') }
  run!('zip', '-qr', File.join(root, 'build', "#{browser}.zip"), '.', chdir: source)
end

# Yields the outcome of packaging the given builds: success and the names of the retained assets.
def package(builds, locales: Hash.new(%w[en nb]))
  Dir.mktmpdir('package-extension-test') do |root|
    write(File.join(root, 'package.json'), JSON.generate('version' => VERSION))
    %w[en nb].each { |locale| write(File.join(root, 'locales', locale, 'messages.json'), '{}') }
    FileUtils.mkdir_p(File.join(root, 'build'))
    run!('git', 'init', '-q', chdir: root)
    run!('git', 'add', 'package.json', chdir: root)
    run!('git', '-c', 'user.name=Test', '-c', 'user.email=test@example.test', '-c', 'commit.gpgsign=false',
         'commit', '-qm', 'Fixture', chdir: root)
    builds.each { |browser, fields| pack(root, browser, fields, locales[browser]) }

    env = { 'BUILD_DIR' => 'build', 'ASSET_PREFIX' => 'test', 'LOCALE_DIR' => 'locales' }
    output, status = Open3.capture2e(env, 'bash', '-c', SCRIPT, chdir: root)
    sums = File.join(root, 'release-artifacts', 'SHA256SUMS.txt')
    assets = File.exist?(sums) ? File.readlines(sums, chomp: true).map { |line| line.split.last } : []
    yield status.success?, assets, output
  end
end

package(BUILDS) do |success, assets, output|
  check("Valid builds were refused: #{output}", success)
  expected = [*BUILDS.keys, 'source'].map { |name| "test-#{VERSION}-#{name}.zip" }
  check("Every built archive must be retained, got #{assets}", assets.sort == expected.sort)
end

package(BUILDS.slice('chrome', 'edge', 'firefox')) do |success, assets, output|
  check("A build without Safari was refused: #{output}", success && assets.length == 4)
end

package({}) { |success, _, _| check('A build without archives must fail', !success) }

{
  'chrome' => { 'background' => EVENT_PAGE },
  'firefox' => { 'background' => SERVICE_WORKER }.merge(GECKO),
  'safari' => { 'background' => SERVICE_WORKER }
}.each do |browser, fields|
  package(BUILDS.merge(browser => fields)) do |success, _, _|
    check("The background of another browser was accepted for #{browser}", !success)
  end
end

# Only Chromium is known to read the "no" catalog as Norwegian Bokmål.
{ 'chrome' => true, 'edge' => true, 'firefox' => false, 'safari' => false }.each do |browser, accepted|
  package(BUILDS, locales: Hash.new(%w[en nb]).merge(browser => %w[en no])) do |success, _, output|
    check("Wrong answer to the \"no\" catalog of #{browser}: #{output}", success == accepted)
  end
end

puts 'Release packaging checks passed.'
