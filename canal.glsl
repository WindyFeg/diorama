uniform sampler2D paint, surface, normals, lights, mist;
uniform float time, dusk, night;
uniform mat3 normalMatrix;
varying vec2 vUv;
varying vec2 pixel;

float reflection(float x, float y, vec2 p) {
    vec2 d = (p - vec2(x, y)) / vec2(15., 60.);
    return exp(-dot(d, d));
}

void main() {
    vec3 data = texture2D(surface, vUv).rgb;
    if (data.g < .08) discard;
    float boat = smoothstep(.5, .92, data.b);
    float water = smoothstep(.04, .46, data.b) * (1. - smoothstep(.47, .6, data.b));
    vec2 p = pixel;
    if (data.b > .01) {
        float phase = p.x < 505. ? .3 : (p.y < 425. ? 2. : 4.);
        float wave = sin(p.x * .09 + p.y * .54 + time * 2.);
        float chop = texture2D(mist, p * vec2(.006, .039) + vec2(.045, .11) * time).r - .5;
        p += water * vec2(wave * .66 + chop * 4., wave * .46 + chop * 2.);
        p += boat * vec2(.76 * sin(time * .91 + phase), 1.56 * sin(time * 1.47 + phase));
    }
    vec2 shift = (p - pixel) * vec2(1., -1.);
    vec2 uv = vUv + shift / vec2(1536., 768.);
    vec2 local = vec2(p.x, 768. - p.y) / vec2(1024., 768.);
    vec3 base = texture2D(paint, uv).rgb;
    vec3 n = normalize(normalMatrix * (texture2D(normals, local).rgb * 2. - 1.));
    vec3 lamp = texture2D(lights, uv).rgb;
    float sun = dot(n, normalize(vec3(.74 + sin(time * .24) * .09, .61, .37)));
    vec3 day = (base - .35) * 1.065 + .37;
    day *= 1. + .095 * sun;
    vec3 sunset = day * vec3(.95, .66, .55) + vec3(.035, .012, .063);
    sunset += vec3(.21, .093, .023) * max(0., sun) * base;
    vec3 moon = base * vec3(.26, .39, .64) + vec3(.003, .023, .060);
    moon += vec3(.035, .065, .12) * max(0., n.y + .35 * n.x);
    vec3 color = day * (1. - dusk - night) + sunset * dusk + moon * night;

    // Each lamp breathes independently; preserve the ribs and wooden shutters.
    float flicker = 1. + .048 * sin(time * 3.6 + p.x * .046) + .022 * sin(time * 7.8 + p.y * .08);
    float dark = dusk * .78 + night;
    vec3 amber = vec3(1., .49, .125);
    color += vec3(1., .63, .22) * lamp.r * (.44 + .48 * dark) * flicker;
    color += amber * lamp.g * (.21 + .64 * dark) * flicker;
    color += amber * lamp.b * dark * (.15 + 2.2 * base.r);

    if (water > .01) {
        float streak = texture2D(mist, p * vec2(.012, .075) + time * vec2(.046, .135)).r;
        float glitter = smoothstep(.55, .86, streak) * (.68 + .32 * sin(p.y * 2.9 + time));
        vec2 w = p + vec2(24. * (streak - .5), 0.);
        float lamps = reflection(459., 445., w) + reflection(613., 440., w)
                    + reflection(729., 500., w) + reflection(388., 497., w);
        color += water * ((.055 + glitter) * lamps * amber * (.29 + 1.85 * dark)
                         + (1. - .55 * dark) * vec3(.23, .27, .28) * glitter);
    }

    gl_FragColor = vec4(color, smoothstep(.09, .78, data.g));
}
