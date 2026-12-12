// =========================================================================
//  AQUAGUARD NG-1  |  "THE PEBBLE WEDGE" v3 — 100% FDM PRINT-FIRST DESIGN
//  Every part sits 100% FLAT on the print bed · <= 45° self-supporting slopes
//  ZERO floating brackets · ZERO mid-air bridges · ZERO support waste!
// =========================================================================

$fn = 48;

// --- View Switches ---
SHOW_ASSEMBLED   = true;   // true = assembled preview | false = 4-piece flat print bed
SHOW_SHELL       = true;
GHOST_SHELL      = true;
SHOW_ELECTRONICS = true;
SHOW_HARDWARE    = true;
SHOW_WIRES       = true;
EXPORT_PART      = "all";  // "all" | "chassis" | "shell" | "pod_base" | "pod_cap"

// --- Palette ---
col_white  = "#F4F4F1";
col_base   = "#E2E3DE";
col_teal   = "#0E9F96";
col_gasket = "#F97316";
col_glass  = "#14181F";
col_pod    = "#ECECE8";

// --- Core Dimensions (mm) ---
W = 184;
D = 160;
H = 56;
WALL = 3.2;
CR = 38;
CLEARANCE = 0.30;
CAM_TILT = 35;             // Front optical wedge face sloped 35° down toward pond (-Y)
CAM_ORIGIN = [W/2, 30, 44]; // Exact 10.8mm behind 35° outer wedge surface -> clean flush eye!

// --- Helpers ---
module squircle(w, d, h, r) {
    hull() {
        for (x = [r, w - r], y = [r, d - r])
            translate([x, y, 0]) cylinder(h = h, r = r);
    }
}

// Print-first Apple-Wedge Shell:
//   - Flat top at Z=H (sits 100% DEAD-FLAT on print bed when flipped!)
//   - Lower front (Y=0..68) forms a clean 35° angled optical slope (<= 45° overhang!)
//   - Soft chamfered side/back walls (>= 50° slope -> self-supporting!)
module wedge_shell_solid(w, d, h, r, inset = 0) {
    iw = w - 2*inset;
    id = d - 2*inset;
    ir = max(8, r - inset);
    // Compute Y offset of the flat top front edge so front face slopes cleanly at 35°
    // Height from waist (0) to top (h): dy = h * tan(35°) ≈ 0.70 * h
    dy_front = h * 0.70;
    translate([inset, inset, 0])
    hull() {
        // Bottom waist rim (Z=0)
        squircle(iw, id, 0.5, ir);
        // Flat top deck (Z=h-0.5), shifted back by dy_front on front edge -> exact 35° wedge!
        translate([12, dy_front, h - 0.5])
            squircle(iw - 24, max(40, id - dy_front - 14), 0.5, max(8, ir - 10));
    }
}

// Self-supporting PCB slide/friction cradle (ZERO floating hook overhangs!)
module pcb_slide_cradle(x, y, bw, bd, z0 = 3.2, h_seat = 8.0, wall_h = 4.5) {
    c = CLEARANCE;
    wt = 2.4;
    translate([x - c, y - c, z0]) {
        if (h_seat > 0) {
            cube([bw + 2*c, 3.2, h_seat]);
            translate([0, bd + 2*c - 3.2, 0]) cube([bw + 2*c, 3.2, h_seat]);
        }
        // Solid corner guide walls (print straight up vertically — zero overhang!)
        for (px = [-wt, bw + 2*c], py = [-wt, bd + 2*c - 6.0])
            translate([px, py, 0]) cube([wt, 8.0, h_seat + wall_h]);
        for (px = [-wt, bw + 2*c - 6.0], py = [-wt, bd + 2*c])
            translate([px, py, 0]) cube([8.0, wt, h_seat + wall_h]);
    }
}

// =========================================================================
//  REALISTIC ELECTRONICS (Exact mm Dimensions)
// =========================================================================
module mod_esp32_s3_cam() {
    color("#1A1F24") cube([58, 28.3, 1.6]);
    color("#C0C6CC") translate([6, 5.1, 1.6]) cube([18, 18, 3.2]);
    color("#B0B7BE") translate([-1, 4, 1.6]) cube([7, 8.9, 3.2]);
    color("#B0B7BE") translate([-1, 15.5, 1.6]) cube([7, 8.9, 3.2]);
    color("#9BA3AB") translate([41, 6.5, -2.0]) cube([15, 15, 2.0]);
    color("#111111") translate([4, 1.0, -2.5]) cube([50, 2.5, 2.5]);
    color("#111111") translate([4, 24.8, -2.5]) cube([50, 2.5, 2.5]);
    color("#22262B") translate([25, 10.15, 1.6]) cube([8, 8, 5.5]);
    color("#0B0D10") translate([29, 14.15, 7.1]) cylinder(h = 4.5, d = 8.5);
    color("#1E6091") translate([29, 14.15, 11.4]) cylinder(h = 0.5, d = 4.6);
}
module mod_battery_2x18650() {
    color("#1F2937") cube([76, 40, 12]);
    color("#10B981") translate([5, 10.5, 11.5]) rotate([0, 90, 0]) cylinder(h = 65, d = 18);
    color("#10B981") translate([5, 29.5, 11.5]) rotate([0, 90, 0]) cylinder(h = 65, d = 18);
    color("#15803D") translate([0, 38, 12]) cube([28, 3, 7]);
}
// SIM800L V2.0 Blue 5V EVB (ACTUAL cart variant: 40.0 x 28.0 mm rotated 28 x 40!)
module mod_sim800l() {
    color("#1D4ED8") cube([28.0, 40.0, 1.6]);
    color("#C4C9CE") translate([6.0, 12.0, 1.6]) cube([15.8, 17.8, 2.4]);
    color("#EAB308") translate([23.0, 35.0, 1.6]) cylinder(h = 2.0, d = 3.0);
    color("#16A34A") translate([18.0, 38.0, 4.0]) cube([6.0, 26.0, 1.2]); // Green PCB antenna strip!
    color("#9FA7B0") translate([6.0, 11.0, -2.2]) cube([16, 15, 2.2]);
}
module mod_cap_2200uf() {
    color("#1D4ED8") cylinder(h = 20, d = 10);
    color("#E5E7EB") translate([0, 0, 19.8]) cylinder(h = 0.5, d = 8.5);
}
module mod_lm2596() {
    color("#1E4E8C") cube([43.2, 21, 1.6]);
    color("#374151") translate([15, 4.5, 1.6]) cube([12, 12, 7.2]);
    color("#2563EB") translate([16, 17, 1.6]) cube([9.5, 4.5, 10]);
    color("#FACC15") translate([17.5, 19.2, 11.5]) cylinder(h = 1.2, d = 2.5);
    color("#CBD5E1") translate([6, 6, 1.6]) cylinder(h = 10, d = 8);
    color("#CBD5E1") translate([35, 14, 1.6]) cylinder(h = 10, d = 8);
}
// KY-019 1-Channel Relay (ACTUAL cart variant: 38.0 x 26.0 mm!)
module mod_relay_1ch() {
    color("#15803D") cube([38.0, 26.0, 1.6]);
    color("#2563EB") translate([10, 5.5, 1.6]) cube([19, 15, 15.2]);
    color("#16A34A") translate([30, 5, 1.6]) cube([7.5, 16, 10.5]);
}
// LM358 100x Gain Blue Amp (ACTUAL cart variant: 33.5 x 14.0 mm!)
module mod_piezo_preamp() {
    color("#1E40AF") cube([33.5, 14.0, 1.6]);
    color("#111827") translate([12, 4, 1.6]) cube([6, 5, 2.0]);
    color("#3B82F6") translate([2, 3, 1.6]) cube([9.5, 8.0, 9.0]);
}
module mod_sct013() {
    color("#1D4ED8") difference() { cube([32, 21, 57]); translate([9, -1, 14]) cube([14, 23, 14]); }
    color("#111111") translate([2, 2, 33]) cube([28, 17, 24]);
    color("#111111") translate([16, 10.5, -14]) cylinder(h = 14, d = 3.5);
}
module mod_pg_gland(d = 12.7) {
    color("#374151") { cylinder(h = 6, d = d + 5, $fn = 6); translate([0, 0, -9]) cylinder(h = 10, d = d - 1.5); }
}
module mod_solar_port() {
    color("#F59E0B") { cylinder(h = 5.5, d = 18.0, $fn = 6); translate([0, 0, -5.0]) cylinder(h = 6.0, d = 15.8); }
    color("#1F2937") translate([0, 0, -9.2]) cylinder(h = 4.5, d = 16.8);
}
module mod_ds18b20() {
    color("#D1D5DB") cylinder(h = 48, d = 6.0);
    color("#111111") translate([0, 0, -14]) cylinder(h = 14, d = 4.5);
}
module mod_float_switch() {
    // ZP2508 measured: M8 thread (7.5-8.0mm) x 10mm below bulkhead, 36mm total length, 18.5mm float
    color("#E5E7EB") translate([0, 0, -10]) cylinder(h = 36, d = 8.0);
    color("#374151") translate([0, 0, 5]) cylinder(h = 15, d = 18.5);
}
module mod_piezo_disc() {
    color("#D4AF37") cylinder(h = 1.0, d = 27.0);
    color("#F3F4F6") translate([0, 0, -0.8]) cylinder(h = 0.8, d = 20.0);
}

// =========================================================================
//  1. 100% FLAT-BED PRINTABLE CHASSIS (ZERO FLOATING PARTS!)
// =========================================================================
module pebble_chassis() {
    color(col_base)
    difference() {
        union() {
            // 100% DEAD-FLAT Z=0 floor + 45° outward bevel -> prints with ZERO supports!
            hull() {
                translate([6, 6, 0]) squircle(W - 12, D - 12, 0.5, CR - 6);
                translate([0, 0, 6]) squircle(W, D, 0.5, CR);
                translate([0, 0, 16]) squircle(W, D, 0.5, CR);
            }
            // Wide solid Labyrinth tongue rim (offset 4.4..10.0mm, top at Z=21.2mm)
            translate([WALL + 1.2, WALL + 1.2, 16])
                squircle(W - 2*(WALL + 1.2), D - 2*(WALL + 1.2), 5.2, CR - 4.2);

            // 2x Flush Top-Corner Mounting Ears (Z=0..5.5 -> sits FLAT on print bed!)
            // Completely outside the waterproof box -> ZERO leaks!
            for (x = [26, W - 44])
                translate([x, D - 6, 0]) squircle(18, 22, 5.5, 6);

            // Flat vertical bottom port shelf (Y=0..10, Z=0..16) -> sits flat on Z=0!
            translate([38, 0, 0]) cube([108, 10, 16.0]);
        }

        // Sealed electronics cavity (starts cleanly inside at offset 10.0mm -> solid 1.5mm inner groove wall!)
        translate([WALL + 6.8, WALL + 6.8, WALL])
            squircle(W - 2*(WALL + 6.8), D - 2*(WALL + 6.8), 24, CR - 9.8);

        // Closed-wall 2.7mm wide x 1.8mm deep Silicone O-Ring Groove (offset 5.8..8.5mm, Z=19.4..21.2mm)
        // Fits 2.5mm round sponge cord snugly with +0.7mm proud crush allowance!
        translate([WALL + 2.6, WALL + 2.6, 19.4])
        difference() {
            squircle(W - 2*(WALL + 2.6), D - 2*(WALL + 2.6), 3.0, CR - 5.6);
            translate([2.7, 2.7, -1])
                squircle(W - 2*(WALL + 5.3), D - 2*(WALL + 5.3), 5.0, CR - 8.3);
        }

        // Bottom Ports (Y=0, Z=9.0): 3x PG9 + 1x SP13 + ePTFE Vent
        for (x = [56, 78, 100])
            translate([x, -2, 9.0]) rotate([-90, 0, 0]) cylinder(h = 16, d = 15.4);
        translate([120, -2, 9.0]) rotate([-90, 0, 0]) cylinder(h = 16, d = 13.2);
        translate([136, -1, 9.0]) rotate([-90, 0, 0]) cylinder(h = 10, d = 8.0);

        // 2x Flush Keyhole Mounting Slots in top ears (outside sealed box!)
        for (x = [35, W - 35]) {
            translate([x, D + 5, -1]) cylinder(h = 8, d = 8.5);
            translate([x - 2.3, D + 5, -1]) cube([4.6, 9, 8]);
        }

        // 4x M3 Screw Holes + Head Pockets ALL THE WAY THROUGH Z=0!
        for (x = [26, W - 26], y = [38, D - 28]) {
            translate([x, y, -1]) cylinder(h = 22.0, d = 3.4);
            translate([x, y, -1]) cylinder(h = 4.2, d = 6.6);
        }
    }

    // 4x Solid Isolated M3 Screw Chimneys (Z=3.0..19.0)
    color(col_base)
    for (x = [26, W - 26], y = [38, D - 28]) {
        translate([x, y, 3.0])
        difference() {
            cylinder(h = 16.0, d = 12.0);
            translate([0, 0, -4]) cylinder(h = 22.0, d = 3.4);
        }
    }

    // Raised Clamping Bosses on bottom ports
    color(col_base) {
        for (x = [56, 78, 100])
            translate([x, 8.0, 9.0]) rotate([-90, 0, 0])
            difference() { cylinder(h = 4.0, d = 20.0); translate([0,0,-1]) cylinder(h = 7, d = 15.4); }
        translate([120, 8.0, 9.0]) rotate([-90, 0, 0])
        difference() { cylinder(h = 4.0, d = 18.0); translate([0,0,-1]) cylinder(h = 7, d = 13.2); }
    }

    if (SHOW_HARDWARE) {
        color("#E5E7EB") translate([136, 1.8, 9.0]) rotate([-90, 0, 0]) cylinder(h = 1.6, d = 7.6);
        color("#374151") translate([136, 0.2, 9.0]) rotate([-90, 0, 0])
            difference() { cylinder(h = 1.6, d = 9.5); translate([0,0,-1]) cylinder(h = 4, d = 5.2); }
        color(col_gasket)
        translate([WALL + 2.7, WALL + 2.7, 19.8])
        difference() {
            squircle(W - 2*(WALL + 2.7), D - 2*(WALL + 2.7), 2.3, CR - 5.7);
            translate([2.5, 2.5, -1]) squircle(W - 2*(WALL + 5.2), D - 2*(WALL + 5.2), 5.0, CR - 8.2);
        }
        color(col_teal)
        translate([3.2, 3.2, 15.8])
        difference() {
            squircle(W - 6.4, D - 6.4, 3.0, CR - 3.2);
            translate([2.8, 2.8, -1]) squircle(W - 12.0, D - 12.0, 6, CR - 6.0);
        }
        for (x = [56, 78, 100]) translate([x, 0, 9.0]) rotate([90, 0, 0]) mod_pg_gland(15.4);
        translate([120, 0, 9.0]) rotate([90, 0, 0]) mod_solar_port();
    }

    // Tool-Free Vertical PCB Slide Cradles (MATCHED TO ACTUAL CART DIMENSIONS!)
    color(col_teal) {
        pcb_slide_cradle(36, 46, 43.2, 21.0, 3.2, 8.0);        // LM2596 Buck (43.2 x 21)
        pcb_slide_cradle(86, 45, 38.0, 26.0, 3.2, 8.0);        // KY-019 Relay (38 x 26)
        pcb_slide_cradle(36, 76, 33.5, 14.0, 3.2, 8.0);        // LM358 Blue Amp (33.5 x 14)
        pcb_slide_cradle(130, 62, 28.0, 40.0, 3.2, 8.0);       // SIM800L V2.0 Blue EVB (28 x 40)
        pcb_slide_cradle(40, 104, 76.0, 40.0, 3.2, 0.0, 14.0); // 2x18650 Battery Pack (76 x 40)
    }

    // Embossed 3D Assembly Labels (positioned cleanly clear of cradles!)
    color("#475569")
    translate([0, 0, 3.2])
    linear_extrude(height = 0.8) {
        translate([58, 36])  text("LM2596",  size = 4.0, halign = "center", font = "Liberation Sans:style=Bold");
        translate([105, 36]) text("RELAY",   size = 4.0, halign = "center", font = "Liberation Sans:style=Bold");
        translate([53, 70])  text("LM358",   size = 3.8, halign = "center", font = "Liberation Sans:style=Bold");
        translate([144, 52]) text("SIM800L", size = 3.6, halign = "center", font = "Liberation Sans:style=Bold");
        translate([78, 96])  text("2x18650", size = 4.2, halign = "center", font = "Liberation Sans:style=Bold");
        translate([56, 16])  text("POD",     size = 3.4, halign = "center", font = "Liberation Sans:style=Bold");
        translate([78, 16])  text("CT",      size = 3.4, halign = "center", font = "Liberation Sans:style=Bold");
        translate([100, 16]) text("AIR",     size = 3.4, halign = "center", font = "Liberation Sans:style=Bold");
        translate([120, 16]) text("SOLAR",   size = 3.1, halign = "center", font = "Liberation Sans:style=Bold");
    }
}

// --- Internal Electronics + Wires ---
module internal_electronics() {
    translate([40, 104, 3.2]) mod_battery_2x18650();
    translate([36, 46, 11.2]) mod_lm2596();
    translate([86, 45, 11.2]) mod_relay_1ch();
    translate([36, 76, 11.2]) mod_piezo_preamp();
    translate([130, 62, 11.2]) mod_sim800l();
    translate([146, 115, 3.2]) mod_cap_2200uf();

    // ESP32-S3 CAM sits flush against the 35° sloped front wedge!
    translate(CAM_ORIGIN) rotate([CAM_TILT, 0, 0]) translate([-29, -14.15, -3.0])
        mod_esp32_s3_cam();

    color("#22C55E") translate([W/2 - 14, 122, H - 5.5]) cylinder(h = 6.2, d = 4.9);
    color("#F59E0B") translate([W/2,      122, H - 5.5]) cylinder(h = 6.2, d = 4.9);
    color("#EF4444") translate([W/2 + 14, 122, H - 5.5]) cylinder(h = 6.2, d = 4.9);
}

module wire_run(pts, col = "#EF4444", d = 1.6) {
    color(col)
    for (i = [0 : len(pts) - 2]) {
        hull() { translate(pts[i]) sphere(d = d, $fn = 10); translate(pts[i + 1]) sphere(d = d, $fn = 10); }
    }
}

module internal_wires() {
    wire_run([[120, 4, 9], [120, 30, 12], [108, 96, 12], [96, 118, 16]], "#EF4444", 1.8);
    wire_run([[36, 102, 16], [30, 74, 16], [30, 50, 14]], "#EF4444", 1.8);
    wire_run([[64, 49, 14], [82, 49, 16]], "#EF4444", 1.6);
    wire_run([[64, 49, 14], [64, 42, 32]], "#EF4444", 1.6);
    wire_run([[64, 49, 14], [128, 72, 16], [134, 78, 14]], "#EF4444", 1.6);
    wire_run([[138, 86, 14], [144, 118, 16]], "#EF4444", 1.4);
    wire_run([[34, 62, 14], [34, 76, 14]], "#EF4444", 1.4);
    wire_run([[120, 6, 7], [92, 18, 7], [32, 36, 7], [32, 102, 8]], "#111827", 1.8);
    wire_run([[46, 42, 7], [92, 42, 7], [136, 76, 10]], "#111827", 1.5);
    wire_run([[123, 52, 21], [123, 28, 16], [100, 4, 9]], "#F97316", 2.0);
    wire_run([[78, 4, 9], [78, 28, 22], [95, 42, 30]], "#3B82F6", 1.6);
    wire_run([[56, 4, 9], [44, 30, 24], [66, 38, 30]], "#EAB308", 1.5);
    wire_run([[56, 4, 9], [56, 30, 26], [76, 38, 30]], "#06B6D4", 1.5);
    wire_run([[56, 4, 9], [56, 34, 12], [56, 82, 13], [48, 82, 14]], "#A855F7", 1.5);
    wire_run([[32, 88, 14], [48, 88, 24], [70, 44, 30]], "#A855F7", 1.5);
    wire_run([[134, 88, 15], [116, 62, 28], [106, 44, 32]], "#22C55E", 1.5);
}

module external_wires() {
    wire_run([[56,-9,9],[56,-34,9],[74,-48,9],[176,-48,9],[W+54,-18,9],[W+54,D*0.64,12]], "#334155", 6.2);
    wire_run([[78,-9,9],[78,-26,8],[122,-30,6],[W+54,-18,6],[W+54,26.5,-10],[W+54,26.5,0]], "#3B82F6", 2.2);
    wire_run([[100,-9,9],[100,-34,8],[142,-56,8],[W+10,-56,8]], "#F97316", 2.6);
    wire_run([[119,-9,9],[119,-30,10],[150,-44,10],[W+10,-44,10]], "#EF4444", 2.2);
    wire_run([[121,-9,8],[121,-28,8],[152,-42,8],[W+10,-42,8]], "#111827", 2.2);
}

// =========================================================================
//  2. PRINT-FIRST WEDGE SHELL (FLAT TOP AT Z=H -> ZERO SUPPORTS WHEN FLIPPED!)
//     35° sloped front wall natively aims ESP32-S3 CAM at the fish!
// =========================================================================
module pebble_shell() {
    shell_alpha = GHOST_SHELL ? 0.25 : 1.0;
    color(col_white, shell_alpha)
    difference() {
        // Outer seamless wedge shell (flat top deck at Z=H, ZERO protruding bumps!)
        translate([0, 0, 18.8])
            wedge_shell_solid(W, D, H - 18.8, CR, inset = 0);

        // Hollow interior (uniform 3.2mm wall)
        translate([0, 0, 16.0])
            wedge_shell_solid(W, D, (H - 18.8) - WALL + 2.8, CR, inset = WALL);

        // Flush 15mm Lens Bore + 19mm Stepped Glass Seat directly through the 35° front slope!
        translate(CAM_ORIGIN) rotate([CAM_TILT, 0, 0]) {
            translate([0, 0, -6]) cylinder(h = 26, d = 15.0);
            translate([0, 0, 8.8]) cylinder(h = 12, d = 19.0);
            // 5.2mm White Night-Flash LED Bore flush beside lens!
            translate([15, 0, -6]) cylinder(h = 26, d = 5.2);
            translate([15, 0, 9.2]) cylinder(h = 12, d = 7.4);
        }

        // 3x Visible 5.2mm Status LED Through-Holes on top deck (Green / Amber / Red — seal from inside!)
        for (x = [W/2 - 14, W/2, W/2 + 14])
            translate([x, 122, H - 8.0]) cylinder(h = 12.0, d = 5.2);
    }

    // Internal O-Ring Compression Ledge inside pebble_shell (Z=20.6..25.0, offset 4.6..9.6mm)
    // Presses straight down on the 2.5mm silicone sponge cord (50% crush seal) when M3 screws tighten!
    color(col_white, shell_alpha)
    intersection() {
        translate([0, 0, 18.8]) wedge_shell_solid(W, D, H - 18.8, CR, inset = 0);
        translate([WALL + 1.4, WALL + 1.4, 20.6])
        difference() {
            squircle(W - 2*(WALL + 1.4), D - 2*(WALL + 1.4), 4.6, CR - 4.4);
            translate([5.0, 5.0, -1])
                squircle(W - 2*(WALL + 6.4), D - 2*(WALL + 6.4), 7.0, CR - 9.4);
        }
    }

    if (SHOW_HARDWARE) {
        color(col_glass, GHOST_SHELL ? 0.35 : 1.0)
        translate(CAM_ORIGIN) rotate([CAM_TILT, 0, 0])
        translate([0, 0, 9.0]) cylinder(h = 2.0, d = 18.6);

        translate(CAM_ORIGIN) rotate([CAM_TILT, 0, 0]) {
            color("#F8FAFC") translate([15, 0, 6.2]) cylinder(h = 4.5, d = 4.9);
            color("#FEF9C3") translate([15, 0, 10.5]) sphere(d = 4.9);
        }
    }

    // Internal M3 Screw Bosses — grow straight DOWN from flat top ceiling (zero overhang!)
    color(col_white, shell_alpha)
    for (x = [26, W - 26], y = [38, D - 28]) {
        translate([x, y, 18.8])
        difference() {
            cylinder(h = H - 18.8 - 1.5, d = 8.8);
            translate([0, 0, -1]) cylinder(h = 18, d = 2.5);
        }
    }

    // Integrated 35° ESP32-S3 CAM Cradle — GROWS DIRECTLY FROM THE 35° SLOPED FRONT WALL!
    // ZERO floating bridges, ZERO supports, 100% fused solid!
    color(col_teal, GHOST_SHELL ? 0.85 : 1.0)
    intersection() {
        // Confine strictly inside the inner wall (WALL + 0.1) so ZERO outer Z-fighting stripes!
        translate([0, 0, 18.8]) wedge_shell_solid(W, D, H - 18.8 - WALL, CR, inset = WALL - 0.5);
        translate(CAM_ORIGIN) rotate([CAM_TILT, 0, 0])
        difference() {
            union() {
                // Solid mounting flange backing plate fused flat into the 35° wall (stops at Z=+8.5, behind glass!)
                translate([-33, -18, -2.0]) cube([66, 36, 10.5]);
            }
            // Carve exact slip-fit pocket for 58 x 28.3 mm ESP32-S3 CAM PCB (Z=-3.4..-1.0)
            translate([-(29 + CLEARANCE), -(14.15 + CLEARANCE), -3.8])
                cube([2*(29 + CLEARANCE), 2*(14.15 + CLEARANCE), 3.2]);
            // Carve open interior clearance for RF shield & camera barrel (Z=-2..+8)
            translate([-25, -11, -2.5]) cube([50, 22, 10.5]);
            // Keep optical bore & glass seat & flash bore completely clear!
            translate([0, 0, -4]) cylinder(h = 20, d = 19.4);
            translate([15, 0, -4]) cylinder(h = 20, d = 7.6);
            // Side clearance for USB-C & microSD
            translate([-36, -12, -4]) cube([8, 24, 9]);
            translate([28, -9, -4]) cube([8, 18, 6]);
        }
    }
}

// =========================================================================
//  3. SUBMERGED SENSOR POD — SELF-SUPPORTING 30° BAYONET TWIST-LOCK
//     45° conical internal roofs -> ZERO bridges, ZERO supports!
// =========================================================================
module sensor_pod_base() {
    color(col_base)
    difference() {
        union() {
            cylinder(h = 24, d = 54);
            translate([0, 0, 24]) cylinder(h = 10, d = 46.8);
            // 3x Bayonet Lugs (r=22.4..24.5) with 45° underside support chamfer (no droop!)
            for (a = [0, 120, 240])
                rotate([0, 0, a])
                hull() {
                    translate([22.4, -3.4, 27.5]) cube([2.1, 6.8, 3.0]);
                    translate([22.0, -3.4, 24.8]) cube([1.2, 6.8, 0.5]);
                }
        }
        // 40.5mm PVC socket (12mm engagement) with EXACT 45° conical roof transition (ZERO overhang droop!)
        translate([0, 0, -1]) cylinder(h = 13, d = 40.5);
        translate([0, 0, 12]) cylinder(h = 9.5, d1 = 40.5, d2 = 21.5);

        translate([0, 0, 24]) cylinder(h = 12, d = 41.0);
        // Cut ALL 3 holes from Z=10..26 so every hole pierces cleanly into the 40.5mm PVC socket!
        translate([0, 0, 10]) cylinder(h = 16, d = 8.5);       // Center: ZP2508 M8 thread (7.5-8.0mm) slip fit
        translate([15.6, 0, 10]) cylinder(h = 16, d = 5.4);   // Side: DS18B20 4.5mm cable exit
        translate([-15.6, 0, 10]) cylinder(h = 16, d = 5.4);  // Opposite: 27mm Piezo cable pass-through
    }
    // DS18B20 Guide Sleeve: 6.6mm ID fits 6.0mm steel probe smoothly above 5.4mm wire exit; clears ZP2508 float
    color(col_teal)
    translate([15.6, 0, 24])
    difference() { cylinder(h = 15, d = 9.8); translate([0,0,-1]) cylinder(h = 17, d = 6.6); }

    if (SHOW_ELECTRONICS) {
        translate([0, 0, 24]) mod_float_switch();
        translate([15.6, 0, 25]) mod_ds18b20();
    }
}

module sensor_pod_cap() {
    color(col_pod, GHOST_SHELL ? 0.32 : 1.0)
    difference() {
        hull() {
            cylinder(h = 12, d = 54);
            translate([0, 0, 58]) sphere(d = 48);
            translate([0, 0, 79]) cylinder(h = 3, d = 30); // Acoustic nose tip at Z=82
        }
        translate([0, 0, -1]) cylinder(h = 11.5, d = 47.4);
        // Self-supporting chamber + accurately measured 27mm piezo pocket (Z=73.5..77.0) with ~2.5mm acoustic nose wall
        translate([0, 0, 10]) cylinder(h = 38, d = 44);
        translate([0, 0, 48]) cylinder(h = 25.5, d1 = 44, d2 = 27.6);
        translate([0, 0, 73.5]) cylinder(h = 3.5, d = 27.6);
        translate([0, 0, 77.0]) cylinder(h = 2.5, d1 = 27.6, d2 = 16);

        // 3x Smooth Internal Bayonet Twist-Lock Channels (rotate_extrude -> ZERO stepped artifacts!)
        // Cut strictly inside r=21.0..24.9 so outer 2.1mm wall stays 100% smooth & solid!
        for (a = [0, 120, 240]) {
            rotate([0, 0, a]) {
                // Vertical entry notch (bottom Z=-1 up to Z=8.2)
                translate([21.0, -4.0, -1]) cube([3.9, 8.0, 9.2]);
                // Smooth 32° internal locking arc (Z=3.5..7.7, zero paper-thin outer skin!)
                translate([0, 0, 3.5])
                rotate_extrude(angle = 32, $fn = 48)
                    translate([21.0, 0, 0]) square([3.9, 4.2]);
            }
        }
        // 6x Pill intake slots positioned cleanly within the vertical d=44 cylinder (Z=16..45)
        for (a = [0 : 60 : 300]) {
            rotate([0, 0, a])
            hull() {
                translate([17, 0, 16]) rotate([0, 90, 0]) cylinder(h = 14, d = 5.5);
                translate([17, 0, 45]) rotate([0, 90, 0]) cylinder(h = 14, d = 5.5);
            }
        }
    }
    // 3x Printable 45° snap-retention ribs beneath Z=73.5 piezo pocket (25.6mm inscribed hold vs 27.0mm disc)
    color(col_pod, GHOST_SHELL ? 0.32 : 1.0)
    for (a = [30, 150, 270]) {
        rotate([0, 0, a])
        hull() {
            translate([12.8, -2.5, 72.0]) cube([2.0, 5.0, 1.5]);
            translate([14.2, -2.5, 70.5]) cube([1.0, 5.0, 0.5]);
        }
    }
    if (SHOW_HARDWARE) {
        color(col_teal)
        translate([0, 0, 10.5])
        difference() { cylinder(h = 2.8, d = 55.4); translate([0,0,-1]) cylinder(h = 5, d = 53.0); }
    }
    if (SHOW_ELECTRONICS) translate([0, 0, 75.8]) mod_piezo_disc();
}

module sensor_pebble() {
    sensor_pod_base();
    translate([0, 0, 24.0]) sensor_pod_cap();
}

// =========================================================================
//  EXPORT & RENDER
// =========================================================================
if (EXPORT_PART == "chassis") {
    pebble_chassis();
} else if (EXPORT_PART == "shell") {
    // Flipped FLAT TOP DOWN onto Z=0 -> 100% print-bed contact, ZERO supports!
    translate([0, D, H]) rotate([180, 0, 0]) pebble_shell();
} else if (EXPORT_PART == "pod_base") {
    sensor_pod_base();
} else if (EXPORT_PART == "pod_cap") {
    sensor_pod_cap();
} else if (SHOW_ASSEMBLED) {
    pebble_chassis();
    if (SHOW_ELECTRONICS) internal_electronics();
    if (SHOW_WIRES && SHOW_ELECTRONICS) internal_wires();
    if (SHOW_WIRES && SHOW_ELECTRONICS) external_wires();
    if (SHOW_SHELL) pebble_shell();
    translate([W + 54, D*0.64, 0]) sensor_pebble();
    if (SHOW_ELECTRONICS) translate([W + 38, 16, 0]) mod_sct013();
} else {
    pebble_chassis();
    translate([0, D + 30, H]) rotate([180, 0, 0]) pebble_shell();
    translate([W + 46, 36, 0]) sensor_pod_base();
    translate([W + 46, 118, 0]) sensor_pod_cap();
}
