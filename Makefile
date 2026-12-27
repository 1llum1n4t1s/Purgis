# https://stackoverflow.com/a/6273809
run_options := $(filter-out $@,$(MAKECMDGOALS))

.PHONY: all clean cleanassets test lint chromium opera firefox npm dig \
	mv3-chromium mv3-firefox mv3-edge mv3-safari ubol-codemirror ubol-codemirror-rebuild \
	compare maxcost medcost mincost modifiers record wasm \
	publish-chromium publish-edge publish-firefox \
	publish-dev-chromium publish-dev-firefox \
	upload-firefox upload-dev-firefox

sources := ./dist/version $(shell find ./assets -type f) $(shell find ./src -type f)
platform := $(wildcard platform/*/*)
assets := dist/build/uAssets
mv3-sources := \
	tools/mv3-locales.mjs \
	tools/expand-includes.mjs \
	tools/make-meta.mjs \
	tools/mv3-countable-rules.mjs \
	tools/mv3-manifest.mjs \
	$(shell find ./src -type f) \
	$(wildcard platform/mv3/*) \
	$(shell find ./platform/mv3/extension -name codemirror-ubol -prune -o -type f) \
	platform/mv3/extension/lib/codemirror/codemirror-ubol/dist/cm6.bundle.ubol.min.js
mv3-data := $(shell find ./dist/build/mv3-data -type f)

mv3-edge-deps := $(wildcard platform/mv3/edge/*)
mv3-safari-deps := $(wildcard platform/mv3/safari/*)

all: chromium firefox npm

dist/build/Purgis.chromium: tools/make-chromium.sh $(sources) $(platform) $(assets)
	tools/make-chromium.sh

# Build the extension for Chromium.
chromium: dist/build/Purgis.chromium

dist/build/Purgis.opera: tools/make-opera.sh $(sources) $(platform) $(assets)
	tools/make-opera.sh

# Build the extension for Opera.
opera: dist/build/Purgis.opera

dist/build/Purgis.firefox: tools/make-firefox.sh $(sources) $(platform) $(assets)
	tools/make-firefox.sh all

# Build the extension for Firefox.
firefox: dist/build/Purgis.firefox

dist/build/Purgis.npm: tools/make-nodejs.sh $(sources) $(platform) $(assets)
	tools/make-npm.sh

npm: dist/build/Purgis.npm

# Dev tools
node_modules:
	bun install --frozen-lockfile

init: node_modules

lint: init
	bun --bun run lint

dist/build/Purgis.dig: tools/make-nodejs.sh $(sources) $(platform) $(assets)
	tools/make-dig.sh

dig: dist/build/Purgis.dig
	cd dist/build/Purgis.dig && bun install

dig-snfe: dig
	cd dist/build/Purgis.dig && bun --bun run snfe $(run_options)

dist/build/mv3-data:
	mkdir -p dist/build/mv3-data

# Purgis: サブモジュールの Makefile は npm を使うため、同じ手順を Bun で回す
# コミット済みの bundle をそのまま使う。前提ファイルを付けると checkout 後の時刻しだいで
# 配信の CI が作り直すので、作るのは bundle が無いときと ubol-codemirror-rebuild を指定したときだけ
codemirror-ubol := platform/mv3/extension/lib/codemirror/codemirror-ubol
build-codemirror-ubol = cd $(codemirror-ubol) && bun install --frozen-lockfile && bun --bun run rollup && bun --bun run minify

$(codemirror-ubol)/dist/cm6.bundle.ubol.min.js:
	$(build-codemirror-ubol)

ubol-codemirror: $(codemirror-ubol)/dist/cm6.bundle.ubol.min.js

ubol-codemirror-rebuild:
	$(build-codemirror-ubol)

dist/build/PurgisLite.chromium: tools/make-mv3.sh $(mv3-sources) $(platform) $(mv3-data) dist/build/mv3-data
	tools/make-mv3.sh chromium

mv3-chromium: ubol-codemirror dist/build/PurgisLite.chromium

dist/build/PurgisLite.firefox: tools/make-mv3.sh $(mv3-sources) $(platform) $(mv3-data) dist/build/mv3-data
	tools/make-mv3.sh firefox

mv3-firefox: ubol-codemirror dist/build/PurgisLite.firefox

dist/build/PurgisLite.edge: tools/make-mv3.sh $(mv3-sources) $(mv3-edge-deps) $(mv3-data) dist/build/mv3-data
	tools/make-mv3.sh edge

mv3-edge: ubol-codemirror dist/build/PurgisLite.edge

dist/build/PurgisLite.safari: tools/make-mv3.sh $(mv3-sources) $(mv3-safari-deps) $(mv3-data) dist/build/mv3-data
	tools/make-mv3.sh safari

mv3-safari: ubol-codemirror dist/build/PurgisLite.safari

dist/build/uAssets:
	tools/pull-assets.sh

clean:
	rm -rf dist/build tmp/node_modules node_modules

cleanassets:
	rm -rf dist/build/mv3-data dist/build/uAssets

# Usage: make publish-publish version=?
publish-chromium:
	bun publish-extension/publish-chromium.js \
		ghowner=1llum1n4t1s \
		ghrepo=Purgis \
		ghtag=$(version) \
		ghasset=chromium.zip \
		crxupdatepath=dist/chromium/update.xml \
		crxkeytoken=ubo_dev_key_path

# Usage: make publish-edge version=?
publish-edge:
	bun publish-extension/publish-edge.js \
		ghowner=1llum1n4t1s \
		ghrepo=Purgis \
		ghtag=$(version) \
		ghasset=chromium.zip \
		datebasedmajor=1 \
		storeid=odfafepnkmbhccpbejgmiehpchacaeak \
		productid=ubo_edge_id \
		notes="See release notes at https://github.com/1llum1n4t1s/Purgis/releases"

# Usage: make publish-firefox version=?
publish-firefox:
	bun publish-extension/publish-firefox.js \
		ghowner=1llum1n4t1s \
		ghrepo=Purgis \
		ghtag=$(version) \
		ghasset=firefox \
		storeid=purgis@1llum1n4t1s.github.io \
		channel=listed

# Usage: make publish-dev-chromium version=?
publish-dev-chromium:
	bun publish-extension/publish-chromium.js \
		ghowner=1llum1n4t1s \
		ghrepo=Purgis \
		ghtag=$(version) \
		ghasset=chromium.zip \
		crxupdatepath=dist/chromium/update-dev.xml \
		crxkeytoken=ubo_dev_key_path

# Usage: make publish-dev-firefox version=?
publish-dev-firefox:
	bun publish-extension/publish-firefox.js \
		ghowner=1llum1n4t1s \
		ghrepo=Purgis \
		ghtag=$(version) \
		ghasset=firefox \
		storeid=purgis@1llum1n4t1s.github.io \
		channel=unlisted

# Usage: make upload-firefox version=?
upload-firefox:
	bun publish-extension/upload-firefox.js \
		ghowner=1llum1n4t1s \
		ghrepo=Purgis \
		ghtag=$(version) \
		ghasset=firefox \
		storeid=purgis@1llum1n4t1s.github.io \
		channel=listed

# Usage: make upload-dev-firefox version=?
upload-dev-firefox:
	bun publish-extension/upload-firefox.js \
		ghowner=1llum1n4t1s \
		ghrepo=Purgis \
		ghtag=$(version) \
		ghasset=firefox \
		storeid=purgis@1llum1n4t1s.github.io \
		channel=unlisted \
		updatepath=./dist/firefox/updates.json

# Not real targets, just convenient for auto-completion at shell prompt
compare:
	@echo
maxcost:
	@echo
medcost:
	@echo
mincost:
	@echo
modifiers:
	@echo
record:
	@echo
wasm:
	@echo
