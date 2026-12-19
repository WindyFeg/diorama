uniform sampler2D mist;
uniform vec2 resolution, center;
uniform float time, scale, dusk, night;
uniform bool street;
uniform float horizon, heading;
varying vec2 vUv;

void main() {
    vec2 p = (vUv - .5) * resolution / resolution.y;
    vec2 wind = vec2(time * .006, time * .001);
    float cloud = texture2D(mist, p * .92 - wind).r;
    cloud += .52 * texture2D(mist, p * vec2(1.8, 2.4) + wind).r - .76;
    vec3 edge = vec3(.053, .095, .13);
    vec3 fog = vec3(.34, .46, .50);
    edge += dusk * vec3(.07, .005, .015) + night * vec3(-.02, -.046, -.025);
    fog += dusk * vec3(.37, -.036, -.15) - night * vec3(.21, .25, .153);
    float halo = exp(-dot(p * vec2(2.4, 5.), p));
    float haze = .72 + .92 * cloud + .28 * exp(-16. * pow(abs(p.y + .08), 2.));
    vec3 color = mix(edge, fog, halo * haze);

    if (street) {
        float y = vUv.y - horizon;
        float u = (heading + atan(p.x * 1.12)) / 6.28318;
        vec3 sky = mix(vec3(.97,.92,.78),vec3(.38,.67,.82),smoothstep(0.,.49,y));
        sky = mix(sky, mix(vec3(1.,.63,.34),vec3(.39,.33,.51),smoothstep(0.,.46,y)), dusk);
        sky = mix(sky,vec3(.073,.132,.23),night);
        sky += cloud * .13;
        for (int i = 0; i < 3; i++) {
            float ridge = texture2D(mist, vec2(u * 4., float(i)*.33)).r;
            float peak = (.26-.077*float(i))*ridge;
            sky = mix(sky,mix(fog,edge,float(i)*.22),.56*(1.-smoothstep(peak,peak+.005,y)));
        }
        float wave = texture2D(mist,vec2(6.*u, y*24.+time*.062)).r;
        vec3 river = mix(fog,edge,smoothstep(0.,1.,-y)) + wave*.1;
        gl_FragColor = vec4(mix(river,sky,smoothstep(-.006,.002,y)),1.);
        return;
    }

    // A soft cast shadow under the floating cutaway.
    vec2 q = (p * resolution.y - center) / scale - vec2(-12., -225.);
    float shadow = length(q / vec2(352., 120.));
    color *= 1. - .76 * (1. - smoothstep(.38, 1.32, shadow));
    color *= 1. - .16 * smoothstep(.22, .62, length(p));
    float grain = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711, .005837))));
    gl_FragColor = vec4(color + (grain - .5) * .018, 1.);
}
