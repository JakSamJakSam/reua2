document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.video').forEach((cont) => {

    const video = cont.querySelector('video');
    const canvas = cont.querySelector('canvas');

    if (!video || !canvas) return;

    const gl = canvas.getContext('webgl', {
      alpha: true,
      premultipliedAlpha: false,
      antialias: true,
      preserveDrawingBuffer: false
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
            // Левая половина — изображение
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

    // Геометрия с правильной ориентацией видео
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

    let textureReady = false;
    let contextLost = false;
    let animationFrame = null;

    // Размеры canvas по пропорциям исходного видео
    function resizeCanvas() {
      if (!video.videoWidth || !video.videoHeight) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      const videoWidth = video.videoWidth / 2;
      const videoHeight = video.videoHeight;

      const displayWidth = canvas.clientWidth;

      if (!displayWidth) return;

      const displayHeight =
        displayWidth * videoHeight / videoWidth;

      canvas.style.height = `${displayHeight}px`;

      const width = Math.round(displayWidth * dpr);
      const height = Math.round(displayHeight * dpr);

      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;

        gl.viewport(0, 0, width, height);
      }
    }

    // Выделяем память текстуры один раз
    function initializeTexture() {
      if (!video.videoWidth || !video.videoHeight) return;

      gl.bindTexture(gl.TEXTURE_2D, texture);

      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        video.videoWidth,
        video.videoHeight,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        null
      );

      textureReady = false;
    }

    // Отрисовка
    function render() {
      if (contextLost) return;

      resizeCanvas();

      if (video.readyState >= video.HAVE_CURRENT_DATA) {
        gl.bindTexture(gl.TEXTURE_2D, texture);

        try {
          gl.texSubImage2D(
            gl.TEXTURE_2D,
            0,
            0,
            0,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            video
          );

          textureReady = true;

        } catch (error) {
          // При ошибке оставляем предыдущий кадр
          console.warn(
            'Не удалось обновить текстуру:',
            error
          );
        }
      }

      if (textureReady) {
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }

      animationFrame = requestAnimationFrame(render);
    }

    // Видео готово к декодированию
    video.addEventListener('loadedmetadata', () => {
      initializeTexture();
      resizeCanvas();
    });

    video.addEventListener('loadeddata', () => {
      initializeTexture();

      video.play().catch(error => {
        console.warn('Ошибка запуска видео:', error);
      });
    });

    // Изменение размеров окна
    window.addEventListener('resize', resizeCanvas);

    // Потеря WebGL-контекста
    canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault();

      contextLost = true;
      textureReady = false;

      if (animationFrame !== null) {
        cancelAnimationFrame(animationFrame);
      }

      console.warn('WebGL context lost');
    });

    // Восстановление WebGL-контекста
    canvas.addEventListener('webglcontextrestored', () => {
      contextLost = false;

      initializeTexture();
      resizeCanvas();

      video.play().catch(() => {
      });

      render();

      console.log('WebGL context restored');
    });

    // Запуск
    video.play().catch(error => {
      console.warn('Автовоспроизведение не запущено:', error);
    });

    requestAnimationFrame(render);
  })
});
