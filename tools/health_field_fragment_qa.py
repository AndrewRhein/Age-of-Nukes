"""Optional Linux/EGL shader probe. Executes the exact marks.gdshader fragment
body in Mesa's surfaceless GLES3 framebuffer, at screen-pixel centres.
Godot identifiers at the boundary are adapted to GLSL uniforms/output.
This is an isolated shader test, not a full-game GPU benchmark.
Run: python3 tools/health_field_fragment_qa.py
"""
import argparse
import ctypes as C
import json
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument("--shader", default="marks.gdshader")
parser.add_argument("--baseline", action="store_true")
parser.add_argument("--record", type=Path)
args = parser.parse_args()
E = C.CDLL("libEGL.so.1")
G = C.CDLL("libGLESv2.so.2")
P, I, U, F, B = C.c_void_p, C.c_int, C.c_uint, C.c_float, C.c_ubyte

def bind(lib, name, result, *types):
    fn = getattr(lib, name)
    fn.restype, fn.argtypes = result, types
    return fn

def ints(*values):
    return (I * len(values))(*values)

def require(value, why):
    if not value:
        raise RuntimeError(why)

platform = bind(E, "eglGetPlatformDisplay", P, U, P, P)
display = platform(0x31DD, None, None)  # EGL_PLATFORM_SURFACELESS_MESA
major, minor = I(), I()
require(display and bind(E, "eglInitialize", U, P, P, P)(display, C.byref(major), C.byref(minor)), "EGL init")
config, count = P(), I()
require(bind(E, "eglChooseConfig", U, P, P, P, I, P)(
    display, ints(0x3033, 1, 0x3040, 0x40, 0x3024, 8, 0x3023, 8, 0x3022, 8, 0x3021, 8, 0x3038),
    C.byref(config), 1, C.byref(count)) and count.value, "EGL ES3 RGBA8 pbuffer")
require(bind(E, "eglBindAPI", U, U)(0x30A0), "bind OpenGL ES")
context = bind(E, "eglCreateContext", P, P, P, P, P)(display, config, None, ints(0x3098, 3, 0x3038))
surface = bind(E, "eglCreatePbufferSurface", P, P, P, P)(display, config, ints(0x3057, 128, 0x3056, 10, 0x3038))
require(context and surface and bind(E, "eglMakeCurrent", U, P, P, P, P)(display, surface, surface, context), "make current")
get_string = bind(G, "glGetString", C.c_char_p, U)
print("Renderer:", get_string(0x1F01).decode(), "GLES:", get_string(0x1F02).decode())

def compile_shader(kind, source):
    shader = bind(G, "glCreateShader", U, U)(kind)
    source = C.c_char_p(source.encode())
    bind(G, "glShaderSource", None, U, I, P, P)(shader, 1, C.byref(source), None)
    bind(G, "glCompileShader", None, U)(shader)
    status = I()
    bind(G, "glGetShaderiv", None, U, U, P)(shader, 0x8B81, C.byref(status))
    if not status.value:
        log = C.create_string_buffer(4096)
        bind(G, "glGetShaderInfoLog", None, U, I, P, P)(shader, len(log), None, log)
        raise RuntimeError(log.value.decode())
    return shader

vertex = """#version 300 es
void main() {
    vec2 corner=vec2(float((gl_VertexID<<1)&2), float(gl_VertexID&2));
    gl_Position=vec4(corner*2.0-1.0,0.0,1.0);
}
"""
source = Path(args.shader).read_text()
body = source.split("void fragment(){", 1)[1]
body = body.replace("ALBEDO=c.rgb;\n ALPHA=c.a;", "fragColor=c;")
require("ALBEDO" not in body and "ALPHA" not in body, "render output adapter")
# Exact pixel-centred coordinates of the shader's bar rectangle. The native
# vertex path aligns the foot to the pixel grid; x=6 and y=2 are the track origin.
fragment = """#version 300 es
precision highp float;
uniform float width;
uniform float share;
uniform float flags;
uniform vec3 team;
uniform bool high_contrast_health;
out vec4 fragColor;
void main(){
 vec3 look=vec3(width,100.0,0.0);
 vec2 px=vec2(gl_FragCoord.x-6.0-floor(look.x*.5),gl_FragCoord.y-2.0-floor(look.y));
""" + body
program = bind(G, "glCreateProgram", U)()
for kind, text in ((0x8B31, vertex), (0x8B30, fragment)):
    bind(G, "glAttachShader", None, U, U)(program, compile_shader(kind, text))
bind(G, "glLinkProgram", None, U)(program)
status = I()
bind(G, "glGetProgramiv", None, U, U, P)(program, 0x8B82, C.byref(status))
require(status.value, "shader program link")
bind(G, "glUseProgram", None, U)(program)
bind(G, "glViewport", None, I, I, I, I)(0, 0, 128, 10)
bind(G, "glDisable", None, U)(0x0BD0)  # disable dithering for readback
loc = bind(G, "glGetUniformLocation", I, U, C.c_char_p)
uniform1f = bind(G, "glUniform1f", None, I, F)
uniform1i = bind(G, "glUniform1i", None, I, I)
uniform3f = bind(G, "glUniform3f", None, I, F, F, F)
read = bind(G, "glReadPixels", None, I, I, I, I, U, U, P)
uniform3f(loc(program, b"team"), 0.7, 0.2, 0.4)
results = []
# Actual fixed field widths for ordinary marks, home and HQ, plus 19px
# lower clamp. Home/HQ are CanvasItem in-game; shared formula probed here.
for width in (19., 37.536, 45.696, 97.):
    uniform1f(loc(program, b"width"), width)
    for high in (0, 1):
        uniform1i(loc(program, b"high_contrast_health"), high)
        fill = (157, 239, 255) if high else (89, 212, 77)
        empty = (97, 57, 29) if high else (203, 59, 51)
        for enemy in (0, 4):
            uniform1f(loc(program, b"flags"), enemy)
            for share in (0., 1/9500, 1/350, 1/52, .25, .5, .75, 1-1/52, 1-1/350, 1-1/9500, 1.):
                uniform1f(loc(program, b"share"), share)
                bind(G, "glClearColor", None, F, F, F, F)(0., 0., 0., 0.)
                bind(G, "glClear", None, U)(0x4000)
                bind(G, "glDrawArrays", None, U, I, I)(4, 0, 3)
                image = (B * (128 * 10 * 4))()
                read(0, 0, 128, 10, 0x1908, 0x1401, image)
                pixel = lambda x, y: tuple(image[(y*128+x)*4:(y*128+x)*4+3])
                near = lambda a, b: max(abs(x-y) for x, y in zip(a, b)) <= 1
                filled = width * share
                if not args.baseline and 0 < share < 1:
                    filled = min(max(filled, 1.), width-1.)
                pixels = [x for x in range(6, 128) if x-6+.5 < width]
                actual_fill = 0
                for x in pixels:
                    expect = fill if x-6+.5 < filled else empty
                    got = pixel(x, 2)
                    require(near(got, expect), f"{width=} {share=} {high=} {enemy=} {x=} {got=} {expect=}")
                    actual_fill += near(got, fill)
                if 0 < share < 1 and not args.baseline:
                    require(0 < actual_fill < len(pixels), "lost partial health endpoint")
                if enemy:
                    require(near(pixel(3, 2), (178, 51, 102)), "enemy seat tab altered")
                result = dict(width=width, share=share, contrast=high, enemy=bool(enemy), fill=actual_fill, pixels=len(pixels))
                # Optional source-backed visual records, including the team
                # tab, backing and track, from actual GL pixel readback.
                if args.record and width == 37.536 and enemy and share in (1/350, .5, 1-1/350, 1-1/9500):
                    result["raster"] = [[tuple(image[(y*128+x)*4:(y*128+x)*4+4]) for x in range(1, 45)] for y in range(0, 8)]
                results.append(result)
print("Pass:", len(results), "exact fragment raster cases with both palettes and seat tab")
if args.record:
    args.record.write_text(json.dumps(results))
