difference() {
    union() {
        import("C:/Users/Admin/.gemini/antigravity/scratch/nigeria-aquaculture-hardware/cad/sensor_pod_base.stl");
        translate([0, 0, 24]) import("C:/Users/Admin/.gemini/antigravity/scratch/nigeria-aquaculture-hardware/cad/sensor_pod_cap.stl");
    }
    translate([-40, 3.2, -5]) cube([80, 40, 120]);
}
use <C:/Users/Admin/.gemini/antigravity/scratch/nigeria-aquaculture-hardware/cad/enclosure.scad>
translate([0, 0, 24]) mod_float_switch();
translate([15.6, 0, 25]) mod_ds18b20();
translate([0, 0, 24 + 75.8]) mod_piezo_disc();
