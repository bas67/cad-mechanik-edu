# CAD Mechanik EDU 2.7.0 — User handbook

## Getting started

CAD Mechanik EDU is an educational 2D, 3D and DC circuit editor. Choose a tool from the left panel or type a command. Model units are millimetres. Save a JSON project before switching tasks. Local work needs no account.

```text
LINE 0,0 100,0
CIRCLE 50,25 10
```

## Coordinates and precision

X,Y is an absolute point; @dX,dY is relative to the last valid point. @length<angle specifies a relative polar point. Positive angles are counterclockwise. SNAP uses the grid, OSNAP geometry points, ORTHO constrains direction. POINT supplies an exact point to the active drawing tool.

```text
LINE 10,10 @60,0
PLINE 0,0 @40<0 @20<90 CLOSE
```

## Selection, view and shortcuts

Click an object; Shift adds to the selection. Properties show its ID. Mouse wheel zooms; middle button or Pan moves the view. FIT fits the drawing. Outside text fields: L line, C circle, R rectangle, V select, H pan, Ctrl+Z undo, Ctrl+Y redo, Esc cancel, F1 help.

```text
SELECT ALL
SELECT NONE
FIT
```

## Drawing 2D contours

A line uses two points, a rectangle two corners, a circle its centre and radius, and an arc its centre, radius and angles. A polyline is a set of segments; CLOSE closes it. A regular polygon uses centre, circumradius and side count.

```text
RECT 0,0 100,60
CIRCLE 15,30 5
ARC 0,0 20 0 90
POLYGON 0,0 20 6
```

## Editing geometry and arrays

Select objects before MOVE, COPY, ROTATE, SCALE, OFFSET, MIRROR or ARRAY. TRIM and EXTEND use two lines; START/END chooses the changed end of the first. FILLET and CHAMFER need two segments sharing an endpoint. Arrays include the original. UNDO reverses the last operation. EXPLODE only breaks selected rectangles into segments.

```text
CIRCLE 35,0 4
SELECT 1
ARRAY POLAR 0,0 6 360
```

## Dimensions, tolerances and fits

DIMH and DIMV measure horizontally and vertically; DIMALIGNED measures actual length. DIMD and DIMR use the ID of a circle or arc. DIMANGLE measures the smaller angle. DIMTOL sets deviations on a selected dimension, DIMFIT its fit designation. Dimensions are associative: a dimension placed on object points (end, midpoint, centre) follows the object when it is moved, grip-edited or its radius changes; if the object is deleted, the dimension stays but loses the association (🔗 in PROPERTIES). Standard deviations require external tables. DIMHOLE and DIMTHREAD annotate existing circles or arcs. DIMSTYLE sets precision, text height, arrow and gap; DIMAPPLY applies the style to selected dimensions.

```text
DIMH 0,0 100,0 0,-12
DIMANGLE 0,0 40,0 30,30 20
```

## Views, sections and hatching

First-angle projection puts the top view below and right view on the left. Third-angle is the reverse. VIEWS generates BOX/TUBE views. SECTION FULL/HALF generates a tube section; HATCH fills a polygon. HATCHSEL uses selected closed rectangles or circles, with holes by the even-odd rule. HATCHPICK (▨ Hatch area tool) hatches the area you click inside – rectangles, circles or connected lines and arcs – skipping islands.

```text
VIEWS BOX FIRST 0,0 60 40 30 20
SECTION FULL 0,0 80 50 30 3
```

## Mechanical parts library

PART opens the 13-generator library; PARTS lists parameters. Dimensions are in mm. Inserted components become ordinary 2D entities and do not retain parameters. Gear and thread models are simplified, not suitable for production.

```text
PART DISC 0,0 240 60 100 12 4
PART GEAR 0,0 2 20 16
```

## Sheets, scale and printing

SHEET opens A4–A0, orientation, scale and title-block settings. SHEETSVG exports the sheet as SVG. Print on the correct paper at 100% / actual size and disable headers, footers and fit-to-page. PDF saving depends on the system print dialog. Check a reference length with a ruler.

```text
SHEET
SHEETSVG
```

## DXF import and export

DXFIMPORT: choose a text DXF, units, scale and append/replace mode. Check preview and report. Import supports LINE, CIRCLE, ARC and 2D polylines with bulge. Text, blocks, dimensions, solids and DWG are not imported. DXF/SVG are exchange formats; JSON preserves the project.

```text
DXFIMPORT
```

## 3D modeling

MODEL3D opens a separate scene. SOLID generates solids; EXTRUDE extrudes a selected single rectangle, circle or closed segment contour. REVOLVE rotates an R,Z profile through 360°. Parameters are editable in the lab. STL/OBJ export a triangle mesh. Boolean operations and STEP import are not supported.

```text
SOLID BOX 60 40 30
SOLID TUBE 80 50 120
REVOLVE 0,0 20,0 20,30 0,30
```

## 12 V electrical systems and diagnostics

ELEC opens the DC lab. Components with matching node labels are connected; 0 means ground. Set parameters and faults, read voltage and current. ESYM inserts a drawing symbol, not a simulated component. The resistive model is educational, not for designing vehicle wiring.

```text
ELEC
ESYM BATTERY 0,0 1
```

## Saving and backing up projects

2D drawings, 3D scenes and circuits use separate JSON formats. Save each in its editor. Local autosave is not a substitute for file backups. Back up projects and the sync queue before updating. Do not clear browser data before exporting.

## CAD Cloud and synchronization

Generate a device token in the cloud portal and connect in CAD Cloud Sync. Create a save point; the queue retries when connectivity returns. A conflict preserves local data: download the current version or save a separate copy. Never share tokens. Web tokens require reauthorization after restart.

## Accounts, classes and CAD Academy

All 44 missions and local progress work without an account. An administrator creates teacher accounts. Teachers create classes, share codes and assign work; students submit JSON projects. Local automatic scores do not replace teacher grades. The school portal needs a PHP/SQLite server and internet.

## Exams and certificates

Local practice works offline. School exams use a server time limit and require answers and project files before the deadline. The teacher issues a certificate after passing. It is an educational certificate, not a state qualification document.

## Teams and reviews

The teacher creates a class team and assigns roles. A designer downloads JSON, edits and uploads a new version with its base number. A reviewer comments; the teacher approves a specific version. Conflicts require manual changes. There is no simultaneous editing or automatic merge.

## Updates and configuration

Electron checks signed Stable/Beta manifests and package SHA-256. The publisher must configure its own public key. Back up, close CAD and manually run the verified installer. The server administrator updates Web. Never install packages from unknown sources.

## Troubleshooting

Drawing invisible? Use FIT and check layer visibility. Command fails? Check syntax, IDs and selection. Partial DXF import? Read the report and check units. Portal inaccessible? Check HTTPS, PHP/PDO SQLite and hosting configuration. Do not clear local storage without project backups.

## Tutorial: mounting plate

Exercise on a blank drawing: create a 100 × 60 mm plate with two Ø10 holes. Follow the steps in the command console. Help steps are a self-checklist, not geometry grading.

1. Save previous work and create a blank drawing.
2. Run RECT 0,0 100,60.
3. Add holes: CIRCLE 15,30 5 and CIRCLE 85,30 5.
4. Add DIMH 0,0 100,0 0,-12; use FIT.
5. Save JSON and check contour and diameters.

```text
RECT 0,0 100,60
CIRCLE 15,30 5
CIRCLE 85,30 5
DIMH 0,0 100,0 0,-12
```

## Tutorial: disc and hole array

On a blank drawing, create a Ø240 disc, Ø60 bore and six Ø8 holes on a Ø100 pitch circle. IDs assume a blank project numbered from 1; check properties.

1. Create a blank drawing.
2. Draw two concentric circles.
3. Draw one mounting hole.
4. Select the hole and run ARRAY POLAR.
5. Check six holes at 60° intervals and save JSON.

```text
CIRCLE 0,0 120
CIRCLE 0,0 30
CIRCLE 50,0 4
SELECT 3
ARRAY POLAR 0,0 6 360
```

## Tutorial: 3D tube

In the 3D lab create a Ø80/Ø50 tube, length 120 mm. Wall thickness is 15 mm. Ideal volume is about 367.57 cm³; the mesh gives an approximation. Export JSON and STL.

1. Save previous 3D scene.
2. In the 2D console run SOLID TUBE 80 50 120.
3. Rotate the solid and inspect the through bore.
4. Read volume and save model JSON.
5. Export STL; do not treat it as a production part.

```text
SOLID TUBE 80 50 120
```

## Tutorial: parallel circuit

In ELEC connect a 12 V source and two 6 Ω resistors in parallel. Ideally each draws 2 A, 4 A total. The model includes selected internal resistances, so readings may differ. Add an open circuit and compare results.

1. Open ELEC and save previous circuit.
2. Add a source between nodes +12 and 0.
3. Add two 6 Ω resistors between the same nodes.
4. Read voltages and currents.
5. Simulate an open branch, compare and save JSON.

```text
ELEC
```

## Teacher guide and lesson plans

45-minute lesson: 5 min introduction, 10 min demonstration, 25 min student work, 5 min review. 1. 2D plate: contour, holes, dimensions; 2. 3D tube: parameters and volume; 3. 12 V circuit: parallel connection and diagnostics. Example rubric: geometry 50%, dimensions or measurements 30%, saving and explanation 20%. Adapt to the class. Materials do not replace curricula or standards.

## Version information and limitations

2.7: help centre, search, F1 context and tutorials. 2.6: teams; 2.5: languages; 2.4: exams; 2.3: updates; 2.2: sync; 2.1: cloud; 2.0: education; 1.9: 3D. Educational project, no guarantee of production compliance. Legacy messages and team portal may remain Polish.

## CAD commands

### LINE — Line

`LINE X1,Y1 X2,Y2`

`LINE 0,0 100,0`

### RECT — Rectangle

`RECT X1,Y1 X2,Y2`

`RECT 0,0 100,60`

### CIRCLE — Circle

`CIRCLE X,Y R`

`CIRCLE 50,30 5`

### ARC — Arc

`ARC X,Y R A1 A2`

`ARC 0,0 20 0 90`

### PLINE — Polyline

`PLINE X1,Y1 X2,Y2 … [CLOSE]`

`PLINE 0,0 40,0 40,20 CLOSE`

### POLYGON — Polygon

`POLYGON X,Y R N [A]`

`POLYGON 0,0 20 6`

### DIM — Linear dimension

`DIM X1,Y1 X2,Y2 OFFSET`

`DIM 0,0 100,0 15`

### DIMALIGNED — Aligned dimension

`DIMALIGNED X1,Y1 X2,Y2 X3,Y3`

`DIMALIGNED 0,0 30,40 0,15`

### DIMH — Horizontal dimension

`DIMH X1,Y1 X2,Y2 X3,Y3`

`DIMH 0,0 100,0 0,-12`

### DIMV — Vertical dimension

`DIMV X1,Y1 X2,Y2 X3,Y3`

`DIMV 100,0 100,60 115,0`

### DIMR — Radius dimension

`DIMR ID A [L]`

`DIMR 1 45 12`

### DIMD — Diameter dimension

`DIMD ID A [L]`

`DIMD 1 30 12`

### DIMANGLE — Angular dimension

`DIMANGLE X0,Y0 X1,Y1 X2,Y2 R`

`DIMANGLE 0,0 40,0 30,30 20`

### ROUGH — Surface roughness symbol

`ROUGH X,Y VALUE [A] [M|N|B]`

`ROUGH 30,50 Ra 3.2 0 M`

### GDT — Geometric tolerance frame

`GDT X,Y SYMBOL VALUE [DATUMS]`

`GDT 75,58 PROSTOP 0.05 A`

### DATUM — Datum symbol

`DATUM X,Y LETTER [A]`

`DATUM 50,0 A -90`

### DIMCONT — Chain dimensions

`DIMCONT X,Y [X,Y …]`

`DIMCONT 50,0 90,0`

### DIMBASE — Baseline dimensions

`DIMBASE X,Y [X,Y …]`

`DIMBASE 50,0 90,0`

### DIMHOLE — Hole designation

`DIMHOLE ID A N [L]`

`DIMHOLE 1 45 4 15`

### DIMTHREAD — Thread designation

`DIMTHREAD ID A PITCH [L]`

`DIMTHREAD 1 45 1.5 15`

### DIMTOL — Tolerance

`DIMTOL UPPER LOWER | DIMTOL OFF`

`DIMTOL 0.025 0`

### DIMFIT — Fit designation

`DIMFIT SYMBOL | DIMFIT OFF`

`DIMFIT H7`

### DIMSTYLE — Dimension style

`DIMSTYLE PRECISION HEIGHT ARROW GAP`

`DIMSTYLE 2 3 2.5 1`

### DIMAPPLY — Apply style

`DIMAPPLY`

`DIMAPPLY`

### MOVE — Move

`MOVE dX,dY`

`MOVE 20,10`

### COPY — Copy

`COPY dX,dY`

`COPY 20,10`

### ROTATE — Rotate

`ROTATE A [X,Y]`

`ROTATE 45 0,0`

### SCALE — Scale

`SCALE FACTOR [X,Y]`

`SCALE 2 0,0`

### OFFSET — Offset

`OFFSET DISTANCE`

`OFFSET 5`

### MIRROR — Mirror

`MIRROR X1,Y1 X2,Y2`

`MIRROR 0,0 0,100`

### FILLET — Fillet

`FILLET ID1 ID2 R`

`FILLET 1 2 5`

### CHAMFER — Chamfer

`CHAMFER ID1 ID2 DISTANCE`

`CHAMFER 1 2 5`

### EXPLODE — Explode

`EXPLODE`

`EXPLODE`

### TRIM — Trim

`TRIM ID1 ID2 [START|END]`

`TRIM 1 2 START`

### EXTEND — Extend

`EXTEND ID1 ID2 [START|END]`

`EXTEND 1 2 END`

### ARRAY — Array

`ARRAY RECT COLS ROWS dX dY | ARRAY POLAR X,Y N A`

`ARRAY POLAR 0,0 6 360`

### DIST — Distance

`DIST X1,Y1 X2,Y2`

`DIST 0,0 30,40`

### AREA — Area, perimeter and centroid

`AREA X,Y`

`AREA 50,30`

### POINT — Point

`POINT X,Y`

`POINT @20<45`

### SELECT — Select

`SELECT ID [ID …] | SELECT ALL | SELECT NONE`

`SELECT 1 2`

### LAYLOCK — Lock layer

`LAYLOCK NAME`

`LAYLOCK Kontur`

### LAYUNLOCK — Unlock layer

`LAYUNLOCK NAME`

`LAYUNLOCK Kontur`

### DELETE — Delete

`DELETE`

`DELETE`

### UNDO — Undo

`UNDO`

`UNDO`

### REDO — Redo

`REDO`

`REDO`

### FIT — Fit view

`FIT`

`FIT`

### HELP — Help

`HELP`

`HELP`

### VIEWS — Views

`VIEWS BOX|TUBE FIRST|THIRD X,Y W H D GAP`

`VIEWS BOX FIRST 0,0 60 40 30 20`

### SECTION — Section

`SECTION FULL|HALF X,Y L OD ID GAP`

`SECTION FULL 0,0 80 50 30 3`

### HATCH — Hatch

`HATCH GAP A X1,Y1 X2,Y2 X3,Y3 …`

`HATCH 3 45 0,0 60,0 60,40 0,40`

### HATCHSEL — Hatch selection

`HATCHSEL GAP A`

`HATCHSEL 3 45`

### HATCHPICK — Hatch area by click

`HATCHPICK X,Y [GAP A]`

`HATCHPICK 30,20 3 45`

### CENTERLINE — Centre line

`CENTERLINE X1,Y1 X2,Y2`

`CENTERLINE 0,0 100,0`

### HIDDENLINE — Hidden line

`HIDDENLINE X1,Y1 X2,Y2`

`HIDDENLINE 0,10 100,10`

### SHEET — Sheet

`SHEET`

`SHEET`

### SHEETSVG — Export sheet

`SHEETSVG`

`SHEETSVG`

### PART — Parts library

`PART [TYPE X,Y PARAMETERS…]`

`PART`

### PARTS — Parts list

`PARTS`

`PARTS`

### DXFIMPORT — DXF import

`DXFIMPORT`

`DXFIMPORT`

### MODEL3D — 3D lab

`MODEL3D`

`MODEL3D`

### SOLID — Solid

`SOLID BOX|CYLINDER|CONE|SPHERE|TUBE|SHAFT|PISTON PARAMETERS…`

`SOLID BOX 60 40 30`

### EXTRUDE — Extrude

`EXTRUDE HEIGHT`

`EXTRUDE 25`

### REVOLVE — Revolve

`REVOLVE R1,Z1 R2,Z2 R3,Z3 …`

`REVOLVE 0,0 20,0 20,30 0,30`

### ELEC — Electrical lab

`ELEC`

`ELEC`

### ESYM — Electrical symbol

`ESYM TYPE X,Y [SCALE]`

`ESYM BATTERY 0,0 1`

### ESYMS — Symbol list

`ESYMS`

`ESYMS`

