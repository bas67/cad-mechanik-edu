const test = require('node:test'),
  assert = require('node:assert/strict'),
  vm = require('node:vm'),
  fs = require('node:fs'),
  path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '../web/index.html'), 'utf8'),
  js = fs.readFileSync(path.join(__dirname, '../web/app.js'), 'utf8');

function setup() {
  let map = new Map(),
    storage = new Map();
  const ctx = new Proxy({}, {
    get: (o, k) => o[k] || (() => {}),
    set: (o, k, v) => (o[k] = v, true)
  });

  function el(tagName = 'DIV') {
    return {
      tagName,
      children: [],
      dataset: {},
      style: {},
      classList: {
        toggle() {}
      },
      checked: true,
      value: '0',
      textContent: '',
      open: false,
      append(...x) {
        this.children.push(...x);
      },
      replaceChildren(...x) {
        this.children = x;
      },
      add(x) {
        this.children.push(x);
      },
      addEventListener() {},
      setAttribute() {},
      get firstChild() {
        return {
          remove: () => this.children.shift()
        };
      },
      getContext() {
        return ctx;
      },
      getBoundingClientRect() {
        return {
          width: 900,
          height: 600,
          left: 0,
          top: 0
        };
      },
      showModal() {
        this.open = true;
      },
      close() {
        this.open = false;
      },
      click() {
        this.onclick?.();
      },
      focus() {},
      select() {}
    };
  }
  for (let [, id] of html.matchAll(/\bid="([^"]+)"/g)) map.set(id, el());
  map.get('step').value = '5';
  let document = {
    getElementById: id => {
      if (!map.has(id)) throw Error('Missing HTML ID ' + id);
      return map.get(id);
    },
    createElement: () => el(),
    querySelectorAll: () => [],
    addEventListener() {},
    activeElement: el()
  };
  let box = vm.createContext({
    document,
    window: {},
    navigator: {},
    location: {
      protocol: 'file:'
    },
    ResizeObserver: class {
      constructor(cb) {
        this.cb = cb;
      }
      observe() {}
    },
    Option: class {},
    localStorage: {
      getItem: k => storage.get(k),
      setItem: (k, v) => storage.set(k, v)
    },
    CadGeometry: require('../web/geometry.js'),
    CadDrawing: require('../web/drawing.js'),
    CadParts: require('../web/parts.js'),
    CadElectrical: require('../web/electrical.js'),
    CadDXF: require('../web/dxf-import.js'),
    CadMissions: require('../web/missions.js'),
    Cad3D: require('../web/model3d.js'),
    CadEduProgress: require('../web/edu-progress.js'),
    console
  });
  vm.runInContext(js, box);
  let run = s => vm.runInContext(s, box);
  run('width=900;height=600;');
  return {
    run,
    cmd: s => run(`command(${JSON.stringify(s)})`),
    data: () => JSON.parse(run('JSON.stringify(doc)')),
    map,
    mission: i => {
      map.get('mission').value = String(i);
      map.get('check').onclick();
      return map.get('missionResult').textContent;
    }
  };
}
test('application polygon mission, exports and compatibility', () => {
  let a = setup();
  a.cmd('POLYGON 0,0 20 6');
  a.cmd('CIRCLE 0,0 8');
  assert.equal(a.data().entities.length, 7);
  assert.match(a.mission(6), /7\/7/);
  assert.match(a.run('svgExport()'), /<circle/);
  assert.match(a.run('dxfExport()'), /CIRCLE/);
  assert.equal(a.data().version, 1);
  a.run('validate(JSON.parse(JSON.stringify(doc)))');
});
test('application fillet atomic undo and redo', () => {
  let a = setup();
  a.cmd('LINE 0,0 40,0');
  a.cmd('LINE 40,0 40,40');
  a.cmd('FILLET 1 2 10');
  assert.match(a.mission(7), /3\/3/);
  assert.equal(a.data().entities.length, 3);
  a.cmd('UNDO');
  assert.equal(a.data().entities.length, 2);
  a.cmd('REDO');
  assert.equal(a.data().entities.length, 3);
});
test('offset, mirror, explode and rejected invalid edit', () => {
  let a = setup();
  a.cmd('CIRCLE 0,0 25');
  a.cmd('SELECT 1');
  a.cmd('OFFSET 5');
  a.cmd('SELECT 1');
  a.cmd('OFFSET -5');
  assert.match(a.mission(8), /3\/3/);
  let old = a.data();
  a.cmd('OFFSET -100');
  assert.deepEqual(a.data(), old);
  a.cmd('RECT 0,0 10,20');
  a.cmd('SELECT 4');
  a.cmd('EXPLODE');
  assert.equal(a.data().entities.length, 7);
  a.cmd('MIRROR 0,0 0,10');
  assert.equal(a.data().entities.length, 11);
  a.cmd('UNDO');
  assert.equal(a.data().entities.length, 7);
});
test('pointer polyline and polygon parameter modal', () => {
  let a = setup();
  a.run("setTool('poly');addPoint(pt(0,0));addPoint(pt(10,0));addPoint(pt(10,10));finishPath(true)");
  assert.equal(a.data().entities.length, 3);
  a.run("setTool('polygon')");
  a.map.get('valueInput').value = '4';
  a.map.get('valueForm').onsubmit({
    preventDefault() {}
  });
  a.run('addPoint(pt(20,20));addPoint(pt(30,20))');
  assert.equal(a.data().entities.length, 7);
});

test('1.3 absolute, relative, polar and aliases; failed command does not move base point', () => {
  let a = setup();
  assert.equal(a.cmd('L 10,10 @60,0'), true);
  assert.equal(a.cmd('L @0,0 @30<90'), true);
  assert.equal(a.cmd('L 1,1 1,1'), false);
  assert.equal(a.cmd('L @0,0 @60<180'), true);
  assert.match(a.run('JSON.stringify(lastPoint)'), /40/);
  assert.equal(a.cmd('L @0,0 @30<270'), true);
  assert.match(a.mission(9), /4\/4/);
  assert.equal(a.cmd('C 20<90 2'), true);
  assert.ok(Math.abs(a.data().entities.at(-1).c.y - 20) < 1e-8);
});
test('1.3 rectangular array and atomic undo/redo', () => {
  let a = setup();
  a.cmd('C 10,10 4');
  a.cmd('SEL 1');
  assert.equal(a.cmd('AR RECT 3 2 25 20'), true);
  assert.match(a.mission(10), /6\/6/);
  assert.equal(a.data().entities.length, 6);
  a.cmd('UNDO');
  assert.equal(a.data().entities.length, 1);
  a.cmd('REDO');
  assert.equal(a.data().entities.length, 6);
});
test('1.3 polar array full and partial sweep', () => {
  let a = setup();
  a.cmd('CIRCLE 0,0 50');
  a.cmd('CIRCLE 35,0 4');
  a.cmd('SELECT 2');
  a.cmd('ARRAY POLAR 0,0 6 360');
  assert.match(a.mission(11), /7\/7/);
  assert.equal(a.data().entities.length, 7);
  a.cmd('SELECT 2');
  a.cmd('ARRAY POLAR 0,0 3 -90');
  let e = a.data().entities.at(-1);
  assert.ok(Math.abs(e.c.x) < 1e-8 && Math.abs(e.c.y + 35) < 1e-8);
});
test('1.3 scale, extend and trim both endpoints', () => {
  let a = setup();
  a.cmd('CIRCLE 0,0 10');
  a.cmd('SELECT 1');
  a.cmd('SCALE 2 0,0');
  a.cmd('LINE 0,30 20,30');
  a.cmd('LINE 40,20 40,40');
  assert.equal(a.cmd('EXTEND 2 3 END'), true);
  assert.match(a.mission(12), /3\/3/);
  a.cmd('LINE -10,20 -10,40');
  assert.equal(a.cmd('EXTEND 2 4 START'), true);
  a.cmd('LINE 10,20 10,40');
  assert.equal(a.cmd('TRIM 2 5 START'), true);
  assert.equal(a.data().entities.find(e => e.id === 2).a.x, 10);
  a.cmd('TRIM 2 5 END');
  assert.equal(a.data().entities.find(e => e.id === 2).b.x, 40);
});
test('1.3 rotated rectangles, scaled arcs and dimension offsets stay compatible', () => {
  let a = setup();
  a.cmd('RECT 0,0 10,20');
  a.cmd('SELECT 1');
  a.cmd('ROTATE 45 0,0');
  assert.equal(a.data().entities.length, 4);
  assert.ok(a.data().entities.every(e => e.type === 'line'));
  a.cmd('UNDO');
  assert.equal(a.data().entities[0].type, 'rect');
  a.cmd('ARC 10,0 5 0 90');
  a.cmd('DIM 0,0 10,0 5');
  a.cmd('SELECT 2 3');
  a.cmd('SCALE 2 10,0');
  let d = a.data();
  assert.equal(d.entities.find(e => e.id === 2).r, 10);
  assert.equal(d.entities.find(e => e.id === 3).offset, 10);
  a.run('validate(JSON.parse(JSON.stringify(doc)))');
});
test('1.3 command hint, history, exact points and rejected edits', () => {
  let a = setup();
  assert.match(a.run('JSON.stringify(suggestions("SC"))'), /SCALE/);
  a.run("setTool('line')");
  a.cmd('POINT 0,0');
  a.cmd('POINT @10<0');
  assert.equal(a.data().entities.length, 1);
  a.cmd('SELECT ALL');
  let prev = a.data();
  assert.equal(a.cmd('SCALE -1'), false);
  assert.equal(a.cmd('ARRAY RECT 500 500 1 1'), false);
  assert.deepEqual(a.data(), prev);
  assert.match(a.run('JSON.stringify(cmdHistory)'), /POINT @10<0/);
  assert.equal(a.cmd('SELECT NONE'), true);
  assert.equal(a.run('selected.size'), 0);
});

test('1.4 projected/aligned dimensions and mouse tools', () => {
  let a = setup();
  a.cmd('RECT 0,0 100,60');
  assert.equal(a.cmd('DIMH 0,0 100,0 0,-12'), true);
  assert.equal(a.cmd('DIMV 100,0 100,60 115,0'), true);
  assert.match(a.mission(13), /3\/3/);
  assert.equal(a.cmd('DIMALIGNED 0,0 30,40 0,15'), true);
  assert.equal(a.run('technicalGeom(doc.entities.at(-1)).value'), 50);
  a.run("setTool('dimhorizontal');addPoint(pt(0,0));addPoint(pt(30,40));addPoint(pt(0,-10))");
  assert.equal(a.run('technicalGeom(doc.entities.at(-1)).value'), 30);
  assert.equal(a.data().version, 2);
  a.run('validate(JSON.parse(JSON.stringify(doc)))');
});
test('1.4 diameter, radius, tolerance and fit mission, export symbols', () => {
  let a = setup();
  a.cmd('CIRCLE 0,0 40');
  a.cmd('CIRCLE 0,0 25');
  assert.equal(a.cmd('DIMD 2 30 12'), true);
  a.cmd('SELECT 3');
  assert.equal(a.cmd('DIMTOL 0.025 0'), true);
  assert.equal(a.cmd('DIMFIT H7'), true);
  assert.equal(a.cmd('DIMR 1 135 12'), true);
  assert.match(a.mission(14), /4\/4/);
  assert.match(a.run('svgExport()'), /Ø50.00 H7 \+0.025\/\+0.000/);
  assert.match(a.run('dxfExport()'), /%%c50.00 H7/);
  let prev = a.data();
  a.cmd('SELECT 3');
  assert.equal(a.cmd('DIMTOL -0.02 0.02'), false);
  assert.deepEqual(a.data(), prev);
  a.cmd('DIMTOL 0.02 -0.02');
  assert.match(a.run('svgExport()'), /±0.020/);
  assert.match(a.run('dxfExport()'), /%%p0.020/);
  a.cmd('DIMTOL OFF');
  a.cmd('DIMFIT OFF');
  assert.equal(a.data().entities[2].tol, undefined);
});
test('1.4 angle and hole/thread missions', () => {
  let a = setup();
  a.cmd('LINE 0,0 40,0');
  a.cmd('LINE 0,0 30,30');
  assert.equal(a.cmd('DIMANGLE 0,0 40,0 30,30 20'), true);
  assert.match(a.mission(15), /3\/3/);
  assert.match(a.run('dxfExport()'), /45.00%%d/);
  a.cmd('CIRCLE 0,0 5');
  a.cmd('CIRCLE 30,0 6');
  assert.equal(a.cmd('DIMHOLE 4 45 4 15'), true);
  assert.equal(a.cmd('DIMTHREAD 5 45 1.5 15'), true);
  assert.match(a.mission(16), /4\/4/);
  assert.match(a.run('svgExport()'), /4 × Ø10.00 THRU/);
  assert.match(a.run('svgExport()'), /M12.00 × 1.5/);
});
test('1.4 style, rotation, mirror and undo', () => {
  let a = setup();
  assert.equal(a.cmd('DIMSTYLE 1 4 3 2'), true);
  a.cmd('DIMH 0,0 30,40 0,-10');
  assert.equal(a.run('technicalGeom(doc.entities[0]).value'), 30);
  assert.equal(a.data().entities[0].style.height, 4);
  a.cmd('SELECT 1');
  a.cmd('ROTATE 90 0,0');
  assert.ok(Math.abs(a.run('technicalGeom(doc.entities[0]).value') - 30) < 1e-8);
  a.cmd('MIRROR 0,0 0,100');
  assert.ok(Math.abs(a.run('technicalGeom(doc.entities.at(-1)).value') - 30) < 1e-8);
  a.cmd('SCALE 2 0,0');
  assert.ok(Math.abs(a.run('technicalGeom(doc.entities.at(-1)).value') - 60) < 1e-8);
  a.cmd('DIMSTYLE 3 5 3 1');
  a.cmd('DIMAPPLY');
  assert.equal(a.data().entities.at(-1).style.height, 5);
  a.cmd('UNDO');
  assert.equal(a.data().entities.at(-1).style.height, 4);
});
test('1.4 reject malformed dimension data and keep legacy reader', () => {
  let a = setup();
  a.cmd('DIM 0,0 10,0 5');
  assert.equal(a.data().version, 1);
  let before = a.data();
  for (let x of ['DIMH 0,0 0,10 5,0', 'DIMANGLE 0,0 10,0 20,0 5', 'DIMSTYLE 5 2 2 1', 'DIMR 99 0',
      'DIMANGLE 0,0 10,0 0,10 -2'
    ]) {
    assert.equal(a.cmd(x), false, x);
    assert.deepEqual(a.data(), before);
  }
  a.cmd('DIMALIGNED 0,0 10,0 0,5');
  assert.throws(() => a.run('validate({...doc,version:1})'));
  assert.throws(() => a.run(
    'validate({...doc,entities:doc.entities.map(e=>e.type==="tdim"?{...e,style:{precision:99}}:e)})'));
});

test('1.5 orthographic views first and third angle; undo as one action', () => {
  let a = setup();
  assert.equal(a.cmd('VIEWS BOX FIRST 0,0 60 40 30 20'), true);
  assert.match(a.mission(17), /3\/3/);
  a.cmd('UNDO');
  assert.equal(a.data().entities.length, 0);
  assert.equal(a.cmd('VIEWS BOX THIRD 0,0 60 40 30 20'), true);
  assert.match(a.mission(18), /3\/3/);
});
test('1.5 tube projections, hidden lines, dxf and round trip', () => {
  let a = setup();
  assert.equal(a.cmd('VIEWS TUBE THIRD 0,0 50 80 30 20'), true);
  assert.equal(a.data().version, 3);
  assert.equal(a.data().entities.filter(e => e.layer === 'hidden15').length, 4);
  assert.match(a.run('svgExport()'), /stroke-dasharray="4 2"/);
  assert.match(a.run('dxfExport()'), /EDU_HIDDEN/);
  a.run('validate(JSON.parse(JSON.stringify(doc)))');
  assert.throws(() => a.run('validate({...doc,version:2})'));
});
test('1.5 hatch around hole, undo and invalid spacing', () => {
  let a = setup();
  a.cmd('RECT 0,0 60,40');
  a.cmd('CIRCLE 30,20 10');
  a.cmd('SELECT 1 2');
  assert.equal(a.cmd('HATCHSEL 3 45'), true);
  assert.match(a.mission(19), /3\/3/);
  let old = a.data();
  assert.equal(a.cmd('HATCH 0 45 0,0 30,0 30,30'), false);
  assert.deepEqual(a.data(), old);
  a.cmd('UNDO');
  assert.equal(a.data().entities.length, 2);
  assert.equal(a.cmd('HATCH 3 45 0,0 60,0 60,40 0,40'), true);
});
test('1.5 full/half tube section, geometry stays outside cavity', () => {
  let a = setup();
  assert.equal(a.cmd('SECTION FULL 0,0 80 50 30 3'), true);
  assert.match(a.mission(20), /4\/4/);
  a.cmd('UNDO');
  assert.equal(a.cmd('SECTION HALF 0,0 80 50 30 3'), true);
  assert.ok(a.data().entities.filter(e => e.layer === 'hatch15').every(e => e.a.y >= 14.999999 && e.b.y >=
    14.999999));
  assert.equal(a.cmd('SECTION FULL 0,0 80 20 30 3'), false);
});
test('1.5 sheet configuration, exact scale, safe SVG, format persistence', () => {
  let a = setup();
  a.cmd('RECT 0,0 100,60');
  assert.equal(a.cmd('SHEET'), true);
  a.map.get('sheet_title').value = 'Tuleja <test> & autor';
  a.map.get('sheetSave').onclick();
  assert.equal(a.data().version, 3);
  assert.match(a.mission(21), /3\/3/);
  assert.match(a.run('makeSheet(doc.sheet)'), /width="297mm" height="210mm"/);
  assert.match(a.run('makeSheet(doc.sheet)'), /Tuleja &lt;test&gt; &amp; autor/);
  assert.match(a.run('makeSheet({...doc.sheet,scale:"1:2"})'), /scale\(0.5\)/);
  assert.equal(a.run('CadDrawing.layout({...doc.sheet,scale:"10:1"},extent()).fit'), false);
  a.run('validate(JSON.parse(JSON.stringify(doc)))');
  a.cmd('DIMH 0,0 100,0 0,-12');
  assert.equal(a.data().version, 3);
  a.cmd('UNDO');
  assert.equal(a.data().sheet.title, 'Tuleja <test> & autor');
});

test('1.6 all six new missions pass on generated parts', () => {
  let cases = [
    ['PART BOLT 0,0 12 60 19 8 30', 'PART WASHER 90,0 24 13'],
    ['PART BEARING 0,0 62 30 8 8'],
    ['PART PISTON 0,0 80 65 20 3'],
    ['PART CONROD 0,0 140 46 26 70 48 18'],
    ['PART RIM 0,0 400 60 112 14 5 5'],
    ['PART GEAR 0,0 2 20 16']
  ];
  for (let [i, commands] of cases.entries()) {
    let a = setup();
    for (let c of commands) assert.equal(a.cmd(c), true, c);
    assert.match(a.mission(22 + i), /Zadanie zaliczone/);
    a.run('validate(JSON.parse(JSON.stringify(doc)))');
  }
});
test('1.6 part insertion atomic undo redo, layers and exports', () => {
  let a = setup();
  a.cmd('LINE 0,0 10,0');
  let old = a.data();
  assert.equal(a.cmd('PART BOLT 20,30 12 60 19 8 30'), true);
  let added = a.data();
  assert.equal(added.version, 3);
  assert.equal(a.run('selected.size'), 12);
  assert.match(a.run('svgExport()'), /stroke-dasharray="4 2"/);
  assert.match(a.run('dxfExport()'), /EDU_HIDDEN/);
  a.cmd('UNDO');
  assert.deepEqual(a.data(), old);
  a.cmd('REDO');
  assert.deepEqual(a.data(), added);
});
test('1.6 invalid dimensions or hidden layer do not modify project', () => {
  let a = setup(),
    old = a.data();
  for (let c of ['PART DISC 0,0 100 80 70 10 5', 'PART GEAR 0,0 2 3 2', 'PART BOLT 0,0 12 60 19 8 61',
      'PART UNKNOWN 0,0 1', 'PART WASHER 0,0 10', 'PART RIM 0,0 400 60 112 14 5.5 5'
    ]) {
    assert.equal(a.cmd(c), false, c);
    assert.deepEqual(a.data(), old);
  }
  a.run('doc.layers.find(l=>l.id==="1").visible=false');
  old = a.data();
  assert.equal(a.cmd('PART BUSH 0,0 80 50'), false);
  assert.deepEqual(a.data(), old);
});
test('1.6 library form preview, validation and insertion', () => {
  let a = setup();
  assert.equal(a.cmd('PART'), true);
  assert.equal(a.map.get('partDialog').open, true);
  a.map.get('partKind').value = 'DISC';
  a.map.get('partKind').onchange();
  assert.match(a.map.get('partPreview').src, /^data:image\/svg\+xml/);
  assert.equal(a.map.get('partInsert').disabled, false);
  a.run('partInputs[0].value="10";partRefresh()');
  assert.equal(a.map.get('partInsert').disabled, true);
  a.map.get('partReset').onclick();
  a.map.get('partOrigin').value = '25,30';
  a.map.get('partOrigin').oninput();
  a.map.get('partInsert').onclick();
  assert.equal(a.map.get('partDialog').open, false);
  assert.equal(a.data().entities[0].c.x, 25);
  assert.equal(a.data().entities[0].c.y, 30);
});

test('1.7 electrical dialog mission repair, measurement, and independent CAD document', () => {
  let a = setup(),
    old = a.data();
  assert.equal(a.cmd('ELEC'), true);
  assert.equal(a.map.get('elecDialog').open, true);
  a.map.get('elecPreset').value = 'M1';
  a.map.get('elecLoadPreset').onclick();
  a.map.get('elecCheck').onclick();
  assert.match(a.map.get('elecStatus').textContent, /niezaliczone/);
  a.run("elecFill(ed17.components.find(c=>c.id==='F1'))");
  a.map.get('elecFault').value = 'OK';
  a.map.get('elecForm').onsubmit({
    preventDefault() {}
  });
  a.map.get('elecCheck').onclick();
  assert.match(a.map.get('elecStatus').textContent, /Zadanie zaliczone/);
  a.map.get('elecProbeA').value = 'L';
  a.map.get('elecProbeB').value = '0';
  a.map.get('elecMeasure').onclick();
  assert.match(a.map.get('elecMeasurement').textContent, /U\(L, 0\) = 11\./);
  assert.deepEqual(a.data(), old);
  assert.match(a.map.get('elecImage').src, /^data:image\/svg/);
});
test('1.7 CAD symbol insertion, export, undo and bad symbol rejection', () => {
  let a = setup();
  assert.equal(a.cmd('ESYM LAMP 0,0 1'), true);
  assert.ok(a.data().entities.some(e => e.type === 'circle'));
  assert.match(a.run('dxfExport()'), /CIRCLE/);
  a.cmd('UNDO');
  assert.equal(a.data().entities.length, 0);
  assert.equal(a.cmd('ESYM INVALID 0,0'), false);
  assert.equal(a.data().entities.length, 0);
});
test('1.7 overload and JSON import validation in electrical editor', () => {
  let a = setup();
  a.cmd('ELEC');
  a.map.get('elecPreset').value = 'M5';
  a.map.get('elecLoadPreset').onclick();
  assert.match(a.map.get('elecStatus').textContent, /Przeciążenie/);
  a.map.get('elecTrip').onclick();
  assert.match(a.map.get('elecStatus').textContent, /Zadziałały: F1/);
  a.map.get('elecCheck').onclick();
  assert.match(a.map.get('elecStatus').textContent, /Zadanie zaliczone/);
  assert.throws(() => a.run('elecImport("{}")'));
  a.run('elecImport(JSON.stringify(E17.presets.CHARGE()))');
  assert.equal(a.run('lesson17'), -1);
});

test('1.8 import dialog, all four academy missions, preview and undo', () => {
  for (let [i, name] of ['plytka-mm', 'cale-auto', 'luk-poly', 'warstwy'].entries()) {
    let a = setup(),
      old = a.data();
    assert.equal(a.cmd('DXFIMPORT'), true);
    a.map.get('dxfExample').value = name;
    a.map.get('dxfExampleLoad').onclick();
    assert.equal(a.map.get('dxfApply').disabled, false);
    assert.match(a.map.get('dxfImage').src, /^data:image\/svg/);
    assert.match(a.map.get('dxfReport').textContent, /Pominięte: brak/);
    assert.deepEqual(a.data(), old);
    a.map.get('dxfApply').onclick();
    assert.match(a.mission(28 + i), /Zadanie zaliczone/);
    a.run('validate(JSON.parse(JSON.stringify(doc)))');
    a.cmd('UNDO');
    assert.deepEqual(a.data(), old);
  }
});
test('1.8 append, replace confirmation, atomic undo, DXF roundtrip of geometry and color', () => {
  let a = setup();
  a.cmd('LINE 0,0 5,0');
  let old = a.data();
  a.cmd('DXFIMPORT');
  a.map.get('dxfExample').value = 'warstwy';
  a.map.get('dxfExampleLoad').onclick();
  a.map.get('dxfMode').value = 'replace';
  a.map.get('dxfApply').onclick();
  assert.deepEqual(a.data(), old);
  a.map.get('dxfConfirm').checked = true;
  a.map.get('dxfApply').onclick();
  assert.equal(a.data().entities.length, 2);
  let r = require('../web/dxf-import.js').parse(a.run('dxfExport()'));
  assert.equal(r.entities.length, 2);
  assert.equal(r.layers[0].name, 'KONTUR');
  assert.equal(r.layers[0].color, '#00ff00');
  a.cmd('UNDO');
  assert.deepEqual(a.data(), old);
  a.cmd('DXFIMPORT');
  a.map.get('dxfExample').value = 'warstwy';
  a.map.get('dxfExampleLoad').onclick();
  a.map.get('dxfApply').onclick();
  assert.equal(a.data().entities.length, 3);
  assert.equal(a.data().layers.length, 5);
  a.cmd('UNDO');
  assert.deepEqual(a.data(), old);
});
test('1.8 unsupported-only DXF and invalid scale never modify project', () => {
  let a = setup();
  a.cmd('LINE 0,0 5,0');
  let old = a.data();
  a.cmd('DXFIMPORT');
  a.run('loadDXF18("0\\nSECTION\\n2\\nENTITIES\\n0\\nTEXT\\n1\\nabc\\n0\\nENDSEC\\n0\\nEOF", "text.dxf")');
  assert.equal(a.map.get('dxfApply').disabled, true);
  a.map.get('dxfExample').value = 'plytka-mm';
  a.map.get('dxfExampleLoad').onclick();
  a.map.get('dxfScale').value = '0';
  a.map.get('dxfScale').oninput();
  assert.equal(a.map.get('dxfApply').disabled, true);
  assert.deepEqual(a.data(), old);
});

test('1.9 3D dialog, commands, independent CAD drawing, undo/redo and missions', () => {
  let a = setup();
  a.cmd('RECT 0,0 40,20');
  a.cmd('SELECT 1');
  let old = a.data();
  assert.equal(a.cmd('EXTRUDE 5'), true);
  assert.equal(a.map.get('modelDialog').open, true);
  assert.equal(a.run('scene19.objects.length'), 1);
  assert.match(a.map.get('m19Stats').textContent, /4000.00 mm³/);
  assert.match(a.map.get('m19Image').src, /^data:image\/svg/);
  assert.deepEqual(a.data(), old);
  a.map.get('m19Undo').onclick();
  assert.equal(a.run('scene19.objects.length'), 0);
  a.map.get('m19Redo').onclick();
  assert.equal(a.run('scene19.objects.length'), 1);
  a.map.get('m19Confirm').checked = false;
  a.map.get('m19Clear').onclick();
  assert.equal(a.run('scene19.objects.length'), 1);
  a.map.get('m19Confirm').checked = true;
  a.map.get('m19Clear').onclick();
  assert.equal(a.run('scene19.objects.length'), 0);
  a.map.get('m19Close').onclick();
  assert.equal(a.cmd('SOLID BOX 60 40 30'), true);
  a.map.get('m19Mission').value = '0';
  a.map.get('m19Check').onclick();
  assert.match(a.map.get('m19Status').textContent, /Zadanie zaliczone/);
  assert.equal(a.cmd('SOLID TUBE 20 30 40'), false);
  assert.equal(a.run('scene19.objects.length'), 1);
  assert.deepEqual(a.data(), old);
});
test('1.9 form edit, JSON import, and 2D profile transfer', () => {
  let a = setup();
  a.cmd('RECT 0,0 10,20');
  a.cmd('SELECT 1');
  a.cmd('MODEL3D');
  a.map.get('m19Use2D').onclick();
  assert.equal(a.map.get('m19Type').value, 'EXTRUDE');
  a.map.get('m19Params').value = '10';
  a.map.get('m19Form').onsubmit({
    preventDefault() {}
  });
  assert.equal(a.run('scene19.objects[0].params[0]'), 10);
  a.run('fill19(0)');
  a.map.get('m19Params').value = '20';
  a.map.get('m19Form').onsubmit({
    preventDefault() {}
  });
  assert.equal(a.run('scene19.objects[0].params[0]'), 20);
  assert.equal(a.run('scene19.objects.length'), 1);
  assert.throws(() => a.run('import19("{}")'));
  a.run('import19(JSON.stringify(M19.empty()))');
  assert.equal(a.run('scene19.objects.length'), 0);
});

test('2.0 local progress records 2D and 3D checks with real mission numbers', () => {
  let a = setup();
  a.cmd('LINE 0,0 100,0');
  a.mission(0);
  assert.equal(a.run('CadEduProgress.read(localStorage)[1].best'), 100);
  a.cmd('MODEL3D');
  a.map.get('m19Mission').value = '0';
  a.map.get('m19Check').onclick();
  assert.equal(a.run('CadEduProgress.read(localStorage)[39].best'), 0);
  a.cmd('SOLID BOX 60 40 30');
  a.map.get('m19Check').onclick();
  assert.equal(a.run('CadEduProgress.read(localStorage)[39].best'), 100);
  a.map.get('eduUI').onclick();
  assert.match(a.map.get('eduSummary').textContent, /2\/44/);
});
test('2.0 electrical and DXF mission IDs are not shifted', () => {
  let a = setup();
  a.cmd('ELEC');
  a.map.get('elecPreset').value = 'M1';
  a.map.get('elecLoadPreset').onclick();
  a.map.get('elecCheck').onclick();
  assert.equal(a.run('CadEduProgress.read(localStorage)[30].best'), 0);
  a.mission(28);
  assert.equal(a.run('CadEduProgress.read(localStorage)[35].best'), 0);
  assert.equal(a.run('CadEduProgress.read(localStorage)[29]'), undefined);
});
test('2.8 text entity: command, edit, height, transforms, exports and validation', () => {
  let a = setup();
  a.cmd('TEXT 10,20 5 Płytka Ø10');
  let d = a.data();
  assert.equal(d.version, 4);
  assert.deepEqual(d.entities[0], {
    id: 1,
    type: 'text',
    layer: d.active,
    a: {
      x: 10,
      y: 20
    },
    h: 5,
    angle: 0,
    text: 'Płytka Ø10'
  });
  a.cmd('TEXT 0,0 3 <90 Opis   boczny');
  assert.equal(a.data().entities[1].text, 'Opis boczny');
  assert.ok(Math.abs(a.data().entities[1].angle - Math.PI / 2) < 1e-12);
  a.cmd('TEXTEDIT 1 Nowy napis');
  assert.equal(a.data().entities[0].text, 'Nowy napis');
  a.cmd('SELECT 1');
  a.cmd('TEXTH 7');
  assert.equal(a.data().entities.find(e => e.id === 1).h, 7);
  a.cmd('SCALE 2 10,20');
  assert.equal(a.data().entities.find(e => e.id === 1).h, 14);
  a.cmd('ROTATE 90 10,20');
  assert.ok(Math.abs(a.data().entities.find(e => e.id === 1).angle - Math.PI / 2) < 1e-12);
  a.cmd('MOVE 5,5');
  assert.deepEqual(a.data().entities.find(e => e.id === 1).a, {
    x: 15,
    y: 25
  });
  let svg = a.run('svgExport()');
  assert.match(svg, /<text[^>]*font-size="14"[^>]*>Nowy napis<\/text>/);
  let dxf = a.run('dxfExport()');
  assert.match(dxf, /TEXT/);
  let r = require('../web/dxf-import.js').parse(dxf);
  let texts = r.entities.filter(e => e.type === 'text').map(e => e.text).sort();
  assert.deepEqual(texts, ['Nowy napis', 'Opis boczny']);
  assert.match(require('../web/dxf-import.js').preview(r), /<text/);
  a.run('validate(JSON.parse(JSON.stringify(doc)))');
  let bad = a.data();
  bad.entities[0].text = 'a\nb';
  assert.throws(() => a.run(`validate(${JSON.stringify(bad)})`));
  bad = a.data();
  bad.version = 3;
  assert.throws(() => a.run(`validate(${JSON.stringify(bad)})`));
  assert.equal(a.cmd('TEXT 0,0 0 x'), false);
  assert.equal(a.cmd('TEXTEDIT 99 x'), false);
  assert.equal(a.cmd('T 1,1 2.5 Alias'), true);
  assert.equal(a.data().entities.at(-1).text, 'Alias');
  a.cmd('SELECT ALL');
  a.cmd('MIRROR 0,0 0,10');
  assert.equal(a.data().entities.filter(e => e.type === 'text').length, 6);
});
test('2.8 grips edit lines, rectangles, circles, arcs and texts', () => {
  let a = setup();
  a.cmd('LINE 0,0 10,0');
  a.cmd('RECT 0,0 20,10');
  a.cmd('CIRCLE 50,50 5');
  a.cmd('ARC 0,0 10 0 90');
  a.cmd('TEXT 1,1 2 X');
  const apply = (id, index, x, y) => a.run(`(() => { let e = doc.entities.find(e => e.id === ${id}); let g = grips28(e)[${index}]; let next = clone(doc); next.entities = next.entities.map(o => o.id === ${id} ? g.apply(clone(e), pt(${x}, ${y})) : o); commit(next, [${id}]); })()`);
  apply(1, 1, 30, 0);
  assert.deepEqual(a.data().entities[0].b, {
    x: 30,
    y: 0
  });
  apply(1, 2, 15, 5);
  assert.deepEqual(a.data().entities[0].a, {
    x: 0,
    y: 5
  });
  apply(2, 1, 40, -5);
  let r = a.data().entities[1];
  assert.deepEqual([r.a, r.b], [{
    x: 0,
    y: -5
  }, {
    x: 40,
    y: 10
  }]);
  apply(3, 1, 60, 50);
  assert.equal(a.data().entities[2].r, 10);
  apply(3, 0, 0, 0);
  assert.deepEqual(a.data().entities[2].c, {
    x: 0,
    y: 0
  });
  apply(4, 2, -10, 0);
  assert.ok(Math.abs(a.data().entities[3].end - Math.PI) < 1e-12);
  apply(5, 0, 7, 8);
  assert.deepEqual(a.data().entities[4].a, {
    x: 7,
    y: 8
  });
  assert.equal(a.run('history.length') > 0, true);
});
test('2.8 pick-point move, copy, rotate and mirror tools', () => {
  let a = setup();
  a.cmd('LINE 0,0 10,0');
  a.run('selected = new Set([1]); activateTool("move")');
  a.run('addPoint(pt(0,0)); addPoint(pt(5,5))');
  assert.deepEqual(a.data().entities[0].a, {
    x: 5,
    y: 5
  });
  a.run('activateTool("copy")');
  a.run('addPoint(pt(5,5)); addPoint(pt(5,15)); addPoint(pt(5,25))');
  assert.equal(a.data().entities.length, 3);
  assert.equal(a.run('JSON.stringify([...selected])'), '[1]');
  a.run('activateTool("rotate")');
  a.run('addPoint(pt(5,5)); addPoint(pt(15,5)); addPoint(pt(5,20))');
  let e = a.data().entities.find(x => x.id === 1);
  assert.ok(Math.abs(e.b.x - 5) < 1e-9 && Math.abs(e.b.y - 15) < 1e-9);
  a.run('activateTool("mirror")');
  a.run('addPoint(pt(0,0)); addPoint(pt(0,10))');
  assert.equal(a.data().entities.length, 4);
  assert.ok(a.run('editPreview28().length') === 0);
  a.run('selected.clear(); activateTool("move")');
  a.run('addPoint(pt(0,0)); addPoint(pt(1,1))');
  assert.equal(a.data().entities.length, 4);
});
test('2.8 teacher mission editor: build, check, store and select', () => {
  let a = setup();
  a.cmd('RECT 0,0 100,60');
  a.cmd('CIRCLE 15,30 5');
  a.cmd('TEXT 5,65 5 Płytka');
  a.cmd('DIMH 0,0 100,0 50,-10');
  a.map.get('mTexts').checked = true;
  a.map.get('mDims').checked = true;
  a.map.get('mStrict').checked = false;
  a.map.get('mTol').value = '0.1';
  a.map.get('mTitle').value = '';
  a.map.get('mFromDrawing').onclick();
  assert.equal(a.run('draft28.length'), 4);
  assert.equal(a.map.get('mTitle').value, 'Moja misja');
  a.map.get('mText').value = 'Narysuj płytkę.';
  a.map.get('mTest').onclick();
  assert.match(a.map.get('mStatus').textContent, /4\/4/);
  a.map.get('mAdd').onclick();
  assert.equal(a.run('custom28.length'), 1);
  assert.equal(a.map.get('mission').value, 'c0');
  a.map.get('check').onclick();
  assert.match(a.map.get('missionResult').textContent, /4\/4/);
  a.cmd('SELECT 2');
  a.cmd('DELETE');
  a.map.get('check').onclick();
  assert.match(a.map.get('missionResult').textContent, /3\/4/);
  assert.match(a.map.get('missionResult').textContent, /brak w rysunku/);
  assert.match(a.run('localStorage.getItem("cad-mechanik-edu-missions-v1")'), /Moja misja/);
  a.map.get('mission').value = '0';
  a.map.get('check').onclick();
  assert.match(a.map.get('missionResult').textContent, /0\/1/);
  a.run('draft28.forEach(c => c.on = false)');
  a.map.get('mAdd').onclick();
  assert.match(a.map.get('mStatus').textContent, /przynajmniej jedno/);
});
test('2.9 window and crossing selection', () => {
  let a = setup();
  a.cmd('LINE 0,0 10,0');
  a.cmd('CIRCLE 50,0 5');
  a.cmd('RECT 100,0 120,20');
  a.cmd('TEXT 0,30 5 Opis');
  const sel = () => a.run('JSON.stringify([...selected].sort((x,y)=>x-y))');
  assert.equal(a.run('JSON.stringify(boxSelect29({xmin:-1,xmax:60,ymin:-6,ymax:6}, false))'), '[1,2]');
  assert.equal(a.run('JSON.stringify(boxSelect29({xmin:5,xmax:52,ymin:-1,ymax:1}, false))'), '[]');
  assert.equal(a.run('JSON.stringify(boxSelect29({xmin:5,xmax:52,ymin:-1,ymax:1}, true))'), '[1,2]');
  assert.equal(a.run('JSON.stringify(boxSelect29({xmin:110,xmax:130,ymin:5,ymax:10}, true))'), '[3]');
  assert.equal(a.run('JSON.stringify(boxSelect29({xmin:47,xmax:53,ymin:-3,ymax:3}, true))'), '[]', 'inside circle does not cross it');
  assert.equal(a.run('JSON.stringify(boxSelect29({xmin:-1,xmax:40,ymin:25,ymax:40}, false))'), '[4]');
  a.run('let A=screen(pt(-1,6)),B=screen(pt(60,-6)); finishBox29({a:A,b:B,shift:false})');
  assert.equal(sel(), '[1,2]');
  a.run('let C=screen(pt(130,25)),D=screen(pt(110,5)); finishBox29({a:C,b:D,shift:true})');
  assert.equal(sel(), '[1,2,3]');
  a.run('finishBox29({a:C,b:C,shift:false})');
  assert.equal(sel(), '[]');
});
test('2.9 dynamic input uses mouse direction and typed values', () => {
  let a = setup();
  a.run('settings.snap=false; activateTool("line"); addPoint(pt(0,0)); hover=pt(3,4)');
  a.run('applyDyn29("50")');
  let l = a.data().entities[0];
  assert.ok(Math.abs(l.b.x - 30) < 1e-9 && Math.abs(l.b.y - 40) < 1e-9);
  a.run('activateTool("line"); addPoint(pt(0,0)); applyDyn29("@10,5")');
  assert.deepEqual(a.data().entities[1].b, {
    x: 10,
    y: 5
  });
  a.run('activateTool("line"); addPoint(pt(0,0)); applyDyn29("20<90")');
  assert.ok(Math.abs(a.data().entities[2].b.y - 20) < 1e-9);
  a.run('activateTool("rect"); addPoint(pt(10,10)); hover=pt(0,0); applyDyn29("40,20")');
  assert.deepEqual(a.data().entities[3].b, {
    x: -30,
    y: -10
  });
  a.run('activateTool("circle"); addPoint(pt(0,0)); hover=pt(0,1); applyDyn29("7.5")');
  assert.equal(a.data().entities[4].r, 7.5);
  a.run('activateTool("poly"); addPoint(pt(0,0)); hover=pt(1,0); applyDyn29("10"); hover=pt(10,5); applyDyn29("10")');
  assert.equal(a.run('points.length'), 3);
  a.run('selected=new Set([1]); activateTool("rotate"); addPoint(pt(0,0)); applyDyn29("90")');
  let r = a.data().entities.find(e => e.id === 1);
  assert.ok(Math.abs(r.b.x + 40) < 1e-9 && Math.abs(r.b.y - 30) < 1e-9);
  a.run('activateTool("line"); addPoint(pt(0,0))');
  assert.throws(() => a.run('applyDyn29("-5")'), /dodatnia/);
  a.run('hover=pt(3,4)');
  assert.match(a.run('liveValue29()'), /^L 5.00/);
  a.run('openDyn29("1")');
  assert.equal(a.map.get('dynInput').hidden, false);
  a.run('closeDyn29()');
  assert.equal(a.map.get('dynInput').hidden, true);
});
test('2.9 teacher mission overlay marks missing criteria and extra objects', () => {
  let a = setup();
  a.cmd('RECT 0,0 100,60');
  a.cmd('CIRCLE 15,30 5');
  a.map.get('mTitle').value = 'Płyta';
  a.map.get('mTol').value = '0.1';
  a.map.get('mStrict').checked = true;
  a.map.get('mFromDrawing').onclick();
  a.map.get('mAdd').onclick();
  a.cmd('SELECT 2');
  a.cmd('MOVE 5,0');
  a.cmd('LINE 200,0 210,0');
  a.map.get('check').onclick();
  assert.equal(a.run('overlay29.missing.length'), 1);
  assert.equal(a.run('overlay29.missing[0].kind'), 'circle');
  assert.equal(a.run('JSON.stringify([...overlay29.extra].sort())'), '[2,3]');
  assert.equal(a.map.get('overlayToggle').hidden, false);
  a.run('draw()');
  a.map.get('overlayToggle').onclick();
  assert.equal(a.run('overlay29.hidden'), true);
  a.cmd('UNDO');
  a.cmd('UNDO');
  a.map.get('check').onclick();
  assert.equal(a.run('overlay29'), null);
  assert.equal(a.map.get('overlayToggle').hidden, true);
});
test('2.10 clipboard: copy, cut, paste at point, paste in place, between drawings', () => {
  let a = setup();
  a.cmd('RECT 10,10 30,20');
  a.cmd('CIRCLE 20,15 3');
  a.cmd('TEXT 10,22 3 Opis');
  a.cmd('SELECT 1 2 3');
  let c = a.run('JSON.stringify(copySel210(false))');
  let clip = JSON.parse(c);
  assert.deepEqual(clip.base, {
    x: 10,
    y: 10
  });
  assert.equal(clip.entities.length, 3);
  a.run('activateTool("paste"); addPoint(pt(100,0))');
  let d = a.data();
  assert.equal(d.entities.length, 6);
  let r = d.entities.find(e => e.id === 4);
  assert.deepEqual([r.a, r.b], [{
    x: 100,
    y: 0
  }, {
    x: 120,
    y: 10
  }]);
  assert.equal(a.run('tool'), 'select');
  assert.equal(a.run('JSON.stringify([...selected])'), '[4,5,6]');
  a.run('pasteStart210(true)');
  assert.equal(a.data().entities.length, 9);
  a.cmd('SELECT 1');
  a.run('copySel210(true)');
  assert.equal(a.data().entities.some(e => e.id === 1), false, 'cut removes');
  // another drawing: clipboard survives, missing layer is recreated
  a.run('let t = JSON.parse(JSON.stringify(clip210)); t.layers=[{id:"L9",name:"Obce",color:"#ff0000",visible:true}]; t.entities.forEach(e=>e.layer="L9"); clip210=t');
  a.run('doc = {version:1,next:1,active:"0",layers:[{id:"0",name:"0",color:"#ffffff",visible:true}],entities:[]}; pasteStart210(true)');
  d = a.data();
  assert.equal(d.entities.length, 1);
  assert.ok(d.layers.some(l => l.id === 'L9'));
  assert.equal(a.run('parseClip210("nie json")'), null);
  assert.equal(a.run('parseClip210(JSON.stringify({format:"x"}))'), null);
  assert.ok(a.run('parseClip210(JSON.stringify(clip210))'));
  a.run('clip210=null; activateTool("paste")');
  assert.equal(a.run('tool'), 'select', 'paste with empty clipboard falls back');
});
test('2.10 context menu items follow the selection and tool', () => {
  let a = setup();
  a.cmd('LINE 0,0 10,0');
  let labels = () => JSON.parse(a.run('JSON.stringify(ctxItems210().filter(Boolean).map(i=>[i[0],!!i[2]]))'));
  let l = labels();
  assert.deepEqual(l.find(x => x[0] === 'Kopiuj (Ctrl+C)'), ['Kopiuj (Ctrl+C)', true]);
  assert.deepEqual(l.find(x => x[0] === 'Wklej (Ctrl+V)'), ['Wklej (Ctrl+V)', true]);
  a.cmd('SELECT 1');
  l = labels();
  assert.deepEqual(l.find(x => x[0] === 'Usuń (Del)'), ['Usuń (Del)', false]);
  a.run('activateTool("poly"); addPoint(pt(0,0)); addPoint(pt(5,0))');
  assert.ok(labels().some(x => x[0] === 'Zakończ (Enter)'));
  a.run('selectAll210()');
  assert.equal(a.run('selected.size'), 1);
  a.run('ctxOpen210(pt(10,10))');
  assert.equal(a.map.get('ctxMenu').hidden, false);
  a.run('ctxClose210()');
  assert.equal(a.map.get('ctxMenu').hidden, true);
});
test('2.11 hatch by clicking inside closed outlines with islands', () => {
  let a = setup();
  a.cmd('RECT 0,0 60,40');
  a.cmd('CIRCLE 30,20 10');
  assert.equal(a.cmd('HATCHPICK 5,5 4 0'), true);
  let hatch = a.data().entities.filter(e => e.layer === 'hatch15');
  assert.ok(hatch.length > 5);
  // horizontal lines through the circle centre must stop at the hole
  assert.ok(hatch.every(l => !(l.a.y > 12 && l.a.y < 28 && Math.min(l.a.x, l.b.x) < 25 && Math.max(l.a.x, l.b.x) > 35)), 'island kept clear');
  let n = a.data().entities.length;
  assert.equal(a.cmd('HATCHPICK 30,20 4 0'), true, 'inside the circle hatches the circle');
  assert.ok(a.data().entities.length > n);
  // L-shaped outline from separate lines
  let b = setup();
  b.cmd('PLINE 0,0 40,0 40,10 10,10 10,30 0,30 CLOSE');
  assert.equal(b.cmd('HATCHPICK 5,20 3 45'), true);
  assert.ok(b.data().entities.some(e => e.layer === 'hatch15'));
  assert.equal(b.cmd('HATCHPICK 30,25 3 45'), false, 'outside the L-shape');
  // slot: two lines + two arcs
  let c = setup();
  c.cmd('LINE 0,0 40,0');
  c.cmd('LINE 40,20 0,20');
  c.cmd('ARC 40,10 10 270 90');
  c.cmd('ARC 0,10 10 90 270');
  assert.equal(c.cmd('HATCHPICK -5,10 2 90'), true, 'slot made of lines and arcs');
  let hs = c.data().entities.filter(e => e.layer === 'hatch15');
  assert.ok(hs.some(l => Math.min(l.a.x, l.b.x) < -5));
  // tool click
  let before = c.data().entities.length;
  c.run('activateTool("hatchpick"); addPoint(pt(100,100))');
  assert.equal(c.data().entities.length, before, 'click outside adds nothing');
  c.run('addPoint(pt(20,10))');
  assert.ok(c.data().entities.length > before, 'tool click hatches');
});

test('2.11 associative dimensions follow edited geometry', () => {
  let a = setup();
  a.cmd('LINE 0,0 50,0');
  a.cmd('DIM 0,0 50,0 10');
  let dim = a.data().entities.find(e => e.type === 'dim');
  assert.equal(JSON.stringify(dim.assoc), JSON.stringify({ a: { id: 1, i: 0, kind: 'END' }, b: { id: 1, i: 1, kind: 'END' } }));
  // move only the line – dimension follows
  a.run('selected = new Set([1])');
  a.cmd('MOVE 5,5');
  dim = a.data().entities.find(e => e.type === 'dim');
  assert.equal(JSON.stringify([dim.a, dim.b]), JSON.stringify([{ x: 5, y: 5 }, { x: 55, y: 5 }]));
  // moving line and dimension together keeps association
  a.run(`selected = new Set([1, ${dim.id}])`);
  a.cmd('MOVE 0,10');
  dim = a.data().entities.find(e => e.type === 'dim');
  assert.equal(dim.a.y, 15);
  assert.ok(dim.assoc?.a, 'still associated');
  // stretch via grips/edit: replace line end point
  a.run(`commit({...doc, entities: doc.entities.map(e => e.id === 1 ? {...e, b: pt(80, 15)} : e)}, [])`);
  dim = a.data().entities.find(e => e.type === 'dim');
  assert.equal(dim.b.x, 80, 'end point followed');
  // deleting the line removes association but keeps the dimension
  a.run('selected = new Set([1])');
  a.cmd('DELETE');
  dim = a.data().entities.find(e => e.type === 'dim');
  assert.ok(dim && !dim.assoc);
  assert.equal(dim.b.x, 80);

  // technical dimension on a rectangle + radius on a circle
  let b = setup();
  b.cmd('RECT 0,0 100,60');
  b.cmd('DIMH 0,0 100,0 0,-12');
  b.cmd('CIRCLE 50,30 10');
  b.run('selected = new Set([3])');
  assert.equal(b.cmd('DIMR 3 45 12'), true);
  let tds = () => b.data().entities.filter(e => e.type === 'tdim');
  assert.ok(tds().every(t => t.assoc), 'both technical dimensions associated');
  b.run('selected = new Set([1, 3])');
  b.cmd('MOVE 10,20');
  let [h, r] = tds();
  assert.equal(JSON.stringify([h.a, h.b]), JSON.stringify([{ x: 10, y: 20 }, { x: 110, y: 20 }]));
  assert.ok(Math.abs(h.c.y - 8) < 1e-9, 'dimension line moved with geometry');
  assert.equal(JSON.stringify(r.a), JSON.stringify({ x: 60, y: 50 }));
  assert.ok(Math.abs(Math.hypot(r.b.x - 60, r.b.y - 50) - 10) < 1e-9);
  // change radius – radius dimension follows
  b.run(`commit({...doc, entities: doc.entities.map(e => e.id === 3 ? {...e, r: 15} : e)}, [])`);
  r = tds()[1];
  assert.ok(Math.abs(Math.hypot(r.b.x - 60, r.b.y - 50) - 15) < 1e-9);
  // invalid assoc in file is rejected
  let bad = { ...b.data() };
  bad.entities = bad.entities.map(e => e.type === 'tdim' ? { ...e, assoc: { z: { id: 1, i: 0, kind: 'END' } } } : e);
  assert.throws(() => b.run(`validate(${JSON.stringify(bad)})`));
});

test('2.12 AREA: exact area, perimeter, holes and centroid', () => {
  let a = setup();
  a.cmd('RECT 0,0 100,60');
  a.cmd('CIRCLE 30,30 10');
  let r = JSON.parse(a.run('JSON.stringify(areaAt212(pt(80, 50)))'));
  assert.ok(Math.abs(r.area - (6000 - Math.PI * 100)) < 1e-6, 'area ' + r.area);
  assert.ok(Math.abs(r.perimeter - 320) < 1e-9);
  assert.equal(r.holes, 1);
  assert.ok(Math.abs(r.holesPerimeter - 20 * Math.PI) < 1e-6);
  let cx = (6000 * 50 - Math.PI * 100 * 30) / (6000 - Math.PI * 100);
  assert.ok(Math.abs(r.centroid.x - cx) < 1e-6 && Math.abs(r.centroid.y - 30) < 1e-6);
  // click inside the hole measures the hole itself
  r = JSON.parse(a.run('JSON.stringify(areaAt212(pt(30, 30)))'));
  assert.ok(Math.abs(r.area - Math.PI * 100) < 1e-6 && r.holes === 0);
  // slot from lines and arcs (one arc traversed in reverse)
  let b = setup();
  b.cmd('LINE 25,20 75,20');
  b.cmd('LINE 75,45 25,45');
  b.cmd('ARC 75,32.5 12.5 270 90');
  b.cmd('ARC 25,32.5 12.5 90 270');
  r = JSON.parse(b.run('JSON.stringify(areaAt212(pt(50, 30)))'));
  assert.ok(Math.abs(r.area - (1250 + Math.PI * 12.5 ** 2)) < 1e-6, 'slot area ' + r.area);
  assert.ok(Math.abs(r.perimeter - (100 + 25 * Math.PI)) < 1e-6);
  assert.ok(Math.abs(r.centroid.x - 50) < 1e-6 && Math.abs(r.centroid.y - 32.5) < 1e-6);
  b.run('var logged212 = []; var log0212 = log; log = s => { logged212.push(s); log0212(s); }');
  assert.equal(b.cmd('AREA 50,30'), true);
  assert.match(b.run('logged212.join("\\n")'), /Pole: 1740\.87 mm² · obwód: 178\.54 mm/);
  assert.equal(b.cmd('AREA 200,200'), false);
  // nested: island inside island is not subtracted twice
  let c = setup();
  c.cmd('RECT 0,0 100,100');
  c.cmd('RECT 20,20 80,80');
  c.cmd('RECT 40,40 60,60');
  r = JSON.parse(c.run('JSON.stringify(areaAt212(pt(10, 10)))'));
  assert.ok(Math.abs(r.area - (10000 - 3600)) < 1e-9 && r.holes === 1);
});

test('2.12 DIMCONT and DIMBASE chain and baseline dimensions', () => {
  let a = setup();
  assert.equal(a.cmd('DIMCONT 10,0'), false, 'needs a previous linear dimension');
  a.cmd('DIMH 0,0 20,0 0,-10');
  assert.equal(a.cmd('DIMCONT 50,0 90,0'), true);
  let t = a.data().entities.filter(e => e.type === 'tdim');
  assert.equal(t.length, 3);
  assert.equal(JSON.stringify(t.map(e => [e.a.x, e.b.x, e.c.y, e.mode])), JSON.stringify([[0, 20, -10, 'horizontal'], [20, 50, -10, 'horizontal'], [50, 90, -10, 'horizontal']]));
  // baseline from the first dimension (selected) stacks away from the geometry
  a.run(`selected = new Set([${t[0].id}])`);
  assert.equal(a.cmd('DBA 50,0 90,0'), true);
  t = a.data().entities.filter(e => e.type === 'tdim').slice(3);
  assert.equal(JSON.stringify(t.map(e => [e.a.x, e.b.x])), JSON.stringify([[0, 50], [0, 90]]));
  assert.ok(t[0].c.y < -10 - 6 && t[1].c.y < t[0].c.y - 6, 'stacked below');
  // vertical chain
  let b = setup();
  b.cmd('DIMV 0,0 0,30 15,0');
  b.cmd('DCO 0,45');
  let v = b.data().entities.filter(e => e.type === 'tdim')[1];
  assert.equal(JSON.stringify([v.a, v.b, v.c.x, v.mode]), JSON.stringify([{ x: 0, y: 30 }, { x: 0, y: 45 }, 15, 'vertical']));
  // preview while hovering with the tool
  b.run(`setTool('dimbase'); hover = pt(0, 80);`);
  let p = JSON.parse(b.run('JSON.stringify(preview())'));
  assert.equal(p.type, 'tdim');
  assert.equal(p.a.y, 30, 'base = first point of the last dimension');
  assert.equal(p.b.y, 80);
});

test('2.12 locked layers: visible, snappable, not selectable or editable', () => {
  let a = setup();
  a.cmd('RECT 0,0 100,60');
  a.cmd('LINE 0,80 100,80');
  let l0 = a.data().layers.find(l => l.id === a.data().entities[0].layer);
  assert.equal(a.cmd('LAYLOCK ' + l0.name), true);
  assert.equal(a.data().layers.find(l => l.id === l0.id).locked, true);
  a.cmd('SELECT ALL');
  assert.equal(a.run('selected.size'), 0, 'select all skips locked');
  assert.equal(a.cmd('SELECT 1'), false, 'explicit select refused');
  a.run('pick(pt(50, 0), false)');
  assert.equal(a.run('selected.size'), 0, 'click skips locked');
  assert.equal(a.cmd('LINE 0,0 10,10'), false, 'cannot draw on locked active layer');
  // direct edit attempt is refused by commit guard
  assert.throws(() => a.run('commit({...doc, entities: doc.entities.filter(e => e.id !== 1)}, [])'));
  assert.equal(a.data().entities.length, 2);
  // snap still finds locked geometry
  assert.ok(a.run('G.anchors(doc.entities[0]).length') > 0);
  // invalid layer lock value rejected, valid one accepted by validate
  let d = a.data();
  assert.doesNotThrow(() => a.run(`validate(${JSON.stringify(d)})`));
  d.layers[0].locked = 'yes';
  assert.throws(() => a.run(`validate(${JSON.stringify(d)})`));
  // unlock and edit again
  assert.equal(a.cmd('LAYUNLOCK ' + l0.id), true);
  assert.equal(a.data().layers.find(l => l.id === l0.id).locked, undefined);
  a.cmd('SELECT 1');
  a.cmd('DELETE');
  assert.equal(a.data().entities.length, 1);
  assert.equal(a.cmd('LAYLOCK nie-ma-takiej'), false);
});

test('2.13 ROUGH, GDT and DATUM drawing symbols', () => {
  let a = setup();
  assert.equal(a.cmd('ROUGH 10,0 3.2'), true);
  let d = a.data(), ents = d.entities;
  assert.equal(d.version, 4, 'text forces version 4');
  let lines = ents.filter(e => e.type === 'line'), txt = ents.find(e => e.type === 'text');
  assert.equal(lines.length, 4, 'two legs, bar and material-removal line');
  assert.equal(txt.text, 'Ra 3.2');
  assert.ok(lines.some(l => l.a.x === 10 && l.a.y === 0), 'tip touches the surface point');
  assert.equal(JSON.stringify(a.run('[...selected]')), JSON.stringify(ents.map(e => e.id)), 'symbol selected as a group');
  a.cmd('UNDO');
  assert.equal(a.data().entities.length, 0, 'one undo removes the whole symbol');
  assert.equal(a.cmd('ROUGH 0,0 Rz 6.3 90 N'), true);
  ents = a.data().entities;
  assert.equal(ents.filter(e => e.type === 'circle').length, 1, 'no-removal symbol has a circle');
  assert.equal(ents.find(e => e.type === 'text').text, 'Rz 6.3');
  assert.ok(Math.abs(ents.find(e => e.type === 'text').angle - Math.PI / 2) < 1e-12, 'rotated with the surface');
  assert.equal(a.cmd('ROUGH 0,0 1.6 X'), true, 'unknown kind letter is treated as part of the value');

  let b = setup();
  assert.equal(b.cmd('GDT 0,0 PROSTOP 0.05 A'), true);
  let g = b.data().entities;
  assert.deepEqual(g.filter(e => e.type === 'text').map(e => e.text), ['0.05', 'A']);
  assert.ok(g.filter(e => e.type === 'line').length >= 4 + 2 + 2, 'frame, separators and glyph');
  assert.equal(b.cmd('GDT 0,20 position Ø0.1 A B C'), true);
  assert.equal(b.cmd('GDT 0,40 płaskość 0.02'), true);
  assert.equal(b.cmd('GDT 0,60 ⊥ 0.02 A'), true, 'unicode symbol accepted');
  assert.equal(b.cmd('GDT 0,0 NIEZNANY 0.1'), false);
  assert.equal(b.cmd('GDT 0,0 POZ 0.1 a b c d'), false, 'max three datums');
  for (let k of ['PROST', 'PLASK', 'OKR', 'WALC', 'ROWN', 'PROSTOP', 'NACH', 'POZ', 'WSPOL', 'SYM', 'BIC'])
    assert.equal(b.cmd(`GDT 0,100 ${k} 0.1`), true, k);

  let c = setup();
  assert.equal(c.cmd('DATUM 50,0 A'), true);
  let t = c.data().entities.find(e => e.type === 'text');
  assert.equal(t.text, 'A');
  assert.ok(t.a.y > 6 && t.angle === 0, 'letter above the surface and upright');
  assert.equal(c.cmd('DATUM 0,0 a 0'), true, 'lowercase letter accepted, box to the right');
  assert.equal(c.cmd('DATUM 0,0 AB'), false);
  // mission/DXF safe: symbols are ordinary entities that pass validation
  assert.doesNotThrow(() => c.run(`validate(${JSON.stringify(c.data())})`));
});

test('2.13 symbol tools place with stored parameters', () => {
  let a = setup();
  a.run(`symArgs213.dimgdt = 'POZ Ø0.1 A B'; activateTool('dimgdt'); addPoint(pt(20, 30));`);
  let t = a.data().entities.filter(e => e.type === 'text').map(e => e.text);
  assert.deepEqual(t, ['Ø0.1', 'A', 'B']);
  a.run(`activateTool('dimrough'); addPoint(pt(5, 5));`);
  assert.ok(a.data().entities.some(e => e.type === 'text' && e.text === 'Ra 3.2'));
  a.run(`activateTool('dimdatum'); addPoint(pt(0, 0));`);
  assert.ok(a.data().entities.some(e => e.type === 'text' && e.text === 'A'));
});

test('2.13 opening an assignment template from the portal link', async () => {
  let a = setup();
  let proj = JSON.stringify({ version: 1, next: 2, active: '0', layers: [{ id: '0', name: 'Kontur', color: '#e4edf7', visible: true, locked: true }], entities: [{ id: 1, type: 'line', layer: '0', a: { x: 0, y: 0 }, b: { x: 50, y: 0 } }] });
  a.run(`globalThis.location = { protocol: 'https:', hash: '', pathname: '/cad/index.html', search: '' };
    globalThis.fetchCalls = [];
    globalThis.fetch = async (u, o) => { fetchCalls.push([u, o.credentials]); return { ok: u.endsWith('=7'), status: u.endsWith('=7') ? 200 : 403, text: async () => ${JSON.stringify(proj)} }; };
    globalThis.confirm = () => true;`);
  assert.equal(await a.run(`openTemplate213('#podklad=7')`), true);
  assert.equal(JSON.stringify(a.run('fetchCalls')), JSON.stringify([['edu.php?template=7', 'same-origin']]));
  assert.equal(a.data().entities.length, 1);
  assert.equal(a.data().layers[0].locked, true, 'locked layer kept');
  assert.equal(await a.run(`openTemplate213('#podklad=8')`), false, '403 reported, drawing kept');
  assert.equal(a.data().entities.length, 1);
  assert.equal(await a.run(`openTemplate213('#cos=1')`), false, 'other hashes ignored');
  a.run('globalThis.confirm = () => false');
  assert.equal(await a.run(`openTemplate213('#podklad=7')`), false, 'user can cancel when drawing not empty');
  a.run(`globalThis.location.protocol = 'cadapp:'`);
  assert.equal(await a.run(`openTemplate213('#podklad=7')`), false, 'desktop app ignores portal links');
});
