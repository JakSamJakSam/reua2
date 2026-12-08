document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.video').forEach((cont) => {

    const video = cont.querySelector('video');
    const canvas = cont.querySelector('canvas');

    if (!video || !canvas) return;

    const gl = canvas.getContext('webgl', {
      alpha: true,
      premultipliedAlpha: false,
      antialias: true
    });

    if (!gl) {
      console.error('WebGL не поддерживается');
      return;
    }

    const vertexShaderSource = `
        attribute vec2 a_position;
        attribute vec2 a_texCoord;

        varying vec2 v_texCoord;

        void main() {
            gl_Position = vec4(a_position, 0.0, 1.0);
            v_texCoord = a_texCoord;
        }
    `;

    const fragmentShaderSource = `
        precision mediump float;

        uniform sampler2D u_video;
        varying vec2 v_texCoord;

        void main() {
            // Левая половина видео — изображение
            vec4 color = texture2D(
                u_video,
                vec2(v_texCoord.x * 0.5, v_texCoord.y)
            );

            // Правая половина — alpha mask
            float alpha = texture2D(
                u_video,
                vec2(0.5 + v_texCoord.x * 0.5, v_texCoord.y)
            ).r;

            gl_FragColor = vec4(color.rgb, alpha);
        }
    `;

    function createShader(type, source) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);

      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error(gl.getShaderInfoLog(shader));
        gl.deleteShader(shader);
        return null;
      }

      return shader;
    }

    const vertexShader = createShader(
      gl.VERTEX_SHADER,
      vertexShaderSource
    );

    const fragmentShader = createShader(
      gl.FRAGMENT_SHADER,
      fragmentShaderSource
    );

    if (!vertexShader || !fragmentShader) return;

    const program = gl.createProgram();

    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error(gl.getProgramInfoLog(program));
      return;
    }

    gl.useProgram(program);

    // Полноэкранный прямоугольник
    const vertices = new Float32Array([
      -1, -1, 0, 0,
      1, -1, 1, 0,
      -1, 1, 0, 1,
      1, 1, 1, 1
    ]);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

    const positionLocation = gl.getAttribLocation(
      program, 'a_position'
    );

    const texCoordLocation = gl.getAttribLocation(
      program, 'a_texCoord'
    );

    gl.enableVertexAttribArray(positionLocation);
    gl.vertexAttribPointer(
      positionLocation, 2, gl.FLOAT, false, 16, 0
    );

    gl.enableVertexAttribArray(texCoordLocation);
    gl.vertexAttribPointer(
      texCoordLocation, 2, gl.FLOAT, false, 16, 8
    );

    // Текстура видео
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);

    gl.texParameteri(
      gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE
    );
    gl.texParameteri(
      gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE
    );
    gl.texParameteri(
      gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR
    );
    gl.texParameteri(
      gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR
    );

    gl.uniform1i(
      gl.getUniformLocation(program, 'u_video'), 0
    );

    gl.clearColor(0, 0, 0, 0);

    function resizeCanvas() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      // Размеры исходного изображения (левая половина packed-видео)
      const videoWidth = video.videoWidth / 2;
      const videoHeight = video.videoHeight;

      // Масштабируем под ширину контейнера, сохраняя пропорции видео
      const displayWidth = canvas.clientWidth;
      const displayHeight = displayWidth * videoHeight / videoWidth;

      canvas.style.height = `${displayHeight}px`;

      const width = Math.round(displayWidth * dpr);
      const height = Math.round(displayHeight * dpr);

      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;

        gl.viewport(0, 0, width, height);
      }
    }

    function render() {
      resizeCanvas();

      if (video.readyState >= video.HAVE_CURRENT_DATA) {
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

        try {
          gl.texImage2D(
            gl.TEXTURE_2D,
            0,
            gl.RGBA,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            video
          );

          gl.clear(gl.COLOR_BUFFER_BIT);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        } catch (error) {
          console.error('Ошибка обновления текстуры:', error);
        }
      }

      requestAnimationFrame(render);
    }

    video.addEventListener('loadeddata', () => {
      video.play().catch(error => {
        console.warn('Автовоспроизведение не запущено:', error);
      });
    });

    video.play().catch(() => {
    });

    requestAnimationFrame(render);
  })
});
