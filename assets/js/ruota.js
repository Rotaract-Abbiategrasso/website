// Ruota del club. Il GLB contiene tre superfici, senza texture o dipendenze esterne.
(() => {
	const section = document.querySelector('#modellino');
	const wheel = section.querySelector('.ruota__modello');
	const canvas = wheel.querySelector('canvas');
	const play = section.querySelector('.ruota__pausa');
	const reduced = matchMedia('(prefers-reduced-motion: reduce)');

	const vertex = `
		attribute vec3 position, normal;
		uniform vec3 angles;
		uniform float lift;
		varying vec3 N, P;
		mat2 turn(float a) {
			return mat2(cos(a), sin(a), -sin(a), cos(a));
		}
		vec3 rotate(vec3 v) {
			v.zx = turn(angles.y) * v.zx;
			v.yz = turn(angles.x) * v.yz;
			v.xy = turn(angles.z) * v.xy;
			return v;
		}
		void main() {
			N = rotate(normal);
			P = rotate(position);
			gl_Position = vec4(P.xy * 0.88 + vec2(0., lift), -P.z * 0.5, 1. - P.z / 4.8);
		}`;

	const fragment = `
		precision highp float;
		varying vec3 N, P;
		uniform int material;

		// Riflessi di due pannelli luminosi e di una luce di taglio.
		float band(float t, float w, float feather) {
			return 1. - smoothstep(w, w + feather, abs(t));
		}
		void main() {
			vec3 n = normalize(N);
			vec3 v = normalize(vec3(0.,0.,4.8) - P);
			vec3 r = reflect(-v,n);
			float edge = 1. - max(dot(n,v), 0.);
			float sky = r.y + r.x * 0.34 + 0.14 * P.y;
			float light = max(dot(n,vec3(-0.49,0.64,0.59)),0.);
			float strip = band(sky - 0.54, 0.095, 0.11) + 0.63 * band(sky + 0.58, 0.035, 0.1);
			float glint = band(r.x + 0.21*r.y + 0.77, 0.02, 0.08);
			float bright = 0.55 + 0.22 * P.y - 0.14 * P.x + 0.25 * light;
			vec3 color;
			if (material == 1) {
				// Smalto bombato, con una riflessione più morbida del metallo.
				color = vec3(0.94,0.055,0.405) * (0.28 + 0.82 * bright);
				color += vec3(1.,0.74,0.85) * (0.06 * strip + 0.12 * glint + 0.45 * edge*edge);
				color += vec3(0.15,0.05,0.09) * band(sky - 0.32, 0.01, 0.2);
			} else {
				float shine = 0.35 + 0.31 * smoothstep(-0.28, 0.16, sky)
					+ 0.21 * light + 0.46 * strip + 0.52 * glint + 0.2 * edge;
				shine -= 0.24 * band(sky + 0.17, 0.035, 0.09);
				color = vec3(1.19,0.83,0.4) * shine;
				color += vec3(0.16,0.35,0.56) * smoothstep(0.84,1.37,shine);
				if (material == 2) {
					vec3 face = vec3(1.,0.895,0.635) * (0.92 + 0.1 * bright);
					color = mix(color, face + 0.12 * strip, smoothstep(0.48,0.92,dot(n,v)));
				}
			}
			gl_FragColor = vec4(color,1.);
		}`;

	// I tre oggetti del modello sono già nello stesso sistema di coordinate.
	function renderer(gl, file) {
		const length = new DataView(file).getUint32(12, true);
		const gltf = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 20, length)));
		const program = gl.createProgram();
		function attach(type, source) {
			const shader = gl.createShader(type);
			gl.shaderSource(shader, source);
			gl.compileShader(shader);
			if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
			gl.attachShader(program, shader);
			gl.deleteShader(shader);
		}
		attach(gl.VERTEX_SHADER, vertex);
		attach(gl.FRAGMENT_SHADER, fragment);
		gl.linkProgram(program);
		if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
		gl.useProgram(program);
		gl.enable(gl.DEPTH_TEST);
		gl.enable(gl.CULL_FACE);

		const buffers = gltf.bufferViews.map(view => {
			const buffer = gl.createBuffer();
			gl.bindBuffer(view.target, buffer);
			gl.bufferData(view.target, new Uint8Array(file, 28 + length + view.byteOffset, view.byteLength), gl.STATIC_DRAW);
			return buffer;
		});
		const position = gl.getAttribLocation(program, 'position');
		const normal = gl.getAttribLocation(program, 'normal');
		const angles = gl.getUniformLocation(program, 'angles');
		const lift = gl.getUniformLocation(program, 'lift');
		const material = gl.getUniformLocation(program, 'material');
		function bind(slot, index) {
			const accessor = gltf.accessors[index];
			gl.bindBuffer(gl.ARRAY_BUFFER, buffers[accessor.bufferView]);
			gl.enableVertexAttribArray(slot);
			gl.vertexAttribPointer(slot, 3, accessor.componentType, false, 0, 0);
		}
		return (pitch, yaw, roll, height) => {
			gl.viewport(0, 0, canvas.width, canvas.height);
			gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
			gl.uniform3f(angles, pitch, yaw, roll);
			gl.uniform1f(lift, height);
			for (const mesh of gltf.meshes) {
				const part = mesh.primitives[0];
				const indices = gltf.accessors[part.indices];
				bind(position, part.attributes.POSITION);
				bind(normal, part.attributes.NORMAL);
				gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffers[indices.bufferView]);
				gl.uniform1i(material, part.material);
				gl.drawElements(gl.TRIANGLES, indices.count, indices.componentType, 0);
			}
		};
	}

	let visible = false, draw, frame, lastTime, time = 0;
	let paused = reduced.matches, turn = 0, drag = null, moved = false;
	let yaw = -0.34, pitch = -0.12;
	function schedule() {
		if (!frame && draw && visible && !document.hidden) frame = requestAnimationFrame(render);
	}

	function render(now) {
		frame = 0;
		const dt = Math.min((now - lastTime) / 1000 || 0.016, 0.05);
		lastTime = now;
		if (!paused && !drag) time += dt;
		const lift = Math.sin(time * 1.52);
		const target = turn - 0.34 * Math.cos(time * 0.82);
		const ease = reduced.matches ? 1 : 1 - Math.exp(-8 * dt);
		if (!drag) {
			yaw += (target - yaw) * ease;
			pitch += (-0.12 + 0.1 * lift - pitch) * ease;
		}
		draw(pitch, yaw, 0.065 * Math.cos(time * 0.95), 0.045 * lift);
		wheel.style.setProperty('--ombra', 0.95 - 0.13 * lift);
		if (!drag && (!paused || Math.abs(target - yaw) > 0.001 || Math.abs(-0.12 + 0.1 * lift - pitch) > 0.001)) schedule();
	}

	function setPaused(value) {
		paused = value;
		const label = value ? 'Avvia il movimento' : 'Pausa';
		play.setAttribute('aria-label', label);
		play.title = label;
		play.classList.toggle('ferma', value);
		schedule();
	}
	play.addEventListener('click', () => setPaused(!paused));
	reduced.addEventListener('change', () => setPaused(reduced.matches));
	document.addEventListener('visibilitychange', schedule);

	wheel.addEventListener('pointerdown', e => {
		if (!e.isPrimary || e.button !== 0) return;
		wheel.setPointerCapture(e.pointerId);
		drag = { x: e.clientX, y: e.clientY, yaw, pitch };
		moved = false;
	});
	wheel.addEventListener('pointermove', e => {
		if (!drag || !e.isPrimary) return;
		const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
		if (!moved && Math.hypot(dx, dy) < 5) return;
		moved = true;
		yaw = drag.yaw + dx / wheel.clientWidth * 5;
		pitch = Math.max(-1.1, Math.min(1.1, drag.pitch + dy / wheel.clientWidth * 3));
		schedule();
	});
	wheel.addEventListener('lostpointercapture', () => {
		drag = null;
		turn = Math.round(yaw / Math.PI) * Math.PI;
		schedule();
	});
	wheel.addEventListener('click', e => {
		if (moved && e.detail) return;
		turn += Math.PI;
		schedule();
	});

	async function init() {
		const gl = canvas.getContext('webgl', { alpha: true, antialias: true });
		if (!gl) return;
		const response = await fetch(wheel.dataset.src);
		if (!response.ok) throw Error(response.statusText);
		draw = renderer(gl, await response.arrayBuffer());
		const resize = () => {
			canvas.width = canvas.height = Math.min(1200, Math.round(wheel.clientWidth * Math.max(1.6, devicePixelRatio)));
			schedule();
		};
		new ResizeObserver(resize).observe(wheel);
		resize();
		wheel.disabled = false;
		setPaused(paused);
		section.classList.add('ruota--pronta');
		canvas.addEventListener('webglcontextlost', () => {
			draw = null;
			cancelAnimationFrame(frame);
			wheel.disabled = true;
			section.classList.remove('ruota--pronta');
		});
	}

	let started = false;
	new IntersectionObserver(([entry]) => {
		visible = entry.isIntersecting;
		if (visible && !started) {
			started = true;
			init().catch(error => console.warn('Ruota 3D non disponibile', error));
		}
		schedule();
	}).observe(wheel);
})();
