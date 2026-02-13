const config = {
  type: Phaser.AUTO,
  width: 800,
  height: 450,
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: 800 },
      debug: false
    }
  },
  scene: {
    preload,
    create,
    update
  }
};

const game = new Phaser.Game(config);

// ================= VARIABLES =================

let player;
let speed = 220;
let jumpForce = 420;
let fastFallSpeed = 900;
let jumpCount = 0;
let maxJumps = 2;


let gameEnemies;
let workEnemies;
let aliens;

let alienBullets;
let iceBalls;

let lives = 3;
let hearts = [];

let isGameOver = false;
let stunned = false;

let currentScene;
let goalGirl;
let hasWon = false;

let cursors;
let restartKey;

// ================= PRELOAD =================

function preload() {
  this.load.image('player', 'assets/player.png');
  this.load.image('gameEnemy', 'assets/game.png');
  this.load.image('workEnemy', 'assets/work.png');
  this.load.image('alien', 'assets/alien.png');
  this.load.image('bullet', 'assets/bullet.png');
  this.load.image('ice', 'assets/ice.png');
  this.load.image('heart', 'assets/heart.png');
  this.load.image('goalGirl', 'assets/you.png');
  this.load.audio('loveMusic', 'assets/love.mp3');
  this.load.image('heartParticle', 'assets/heart.png');


}

// ================= CREATE =================

function create() {

  currentScene = this;
  isGameOver = false;
  hasWon = false;
  stunned = false;
  lives = 3;
  hearts = [];

  this.cameras.main.setBackgroundColor('#bde0fe');

  // Mundo largo
  this.physics.world.setBounds(0, 0, 5000, 450);
  this.cameras.main.setBounds(0, 0, 5000, 450);

  // Plataformas
  const platforms = this.physics.add.staticGroup();

  for (let i = 0; i < 5000; i += 800) {
    platforms.create(i + 400, 430)
      .setDisplaySize(800, 40)
      .refreshBody();
  }

  platforms.create(900, 350);
  platforms.create(1300, 300);
  platforms.create(1700, 380);
  platforms.create(2100, 250);
  platforms.create(2600, 320);
  platforms.create(3100, 280);
  platforms.create(3600, 350);
  platforms.create(4100, 300);
  platforms.create(4600, 260);

  // Player
  player = this.physics.add.sprite(100, 300, 'player');
  player.setCollideWorldBounds(true);
  this.physics.add.collider(player, platforms);

  this.cameras.main.startFollow(player);

  cursors = this.input.keyboard.createCursorKeys();
  restartKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.R);

  // ================= ENEMIGOS =================

  gameEnemies = this.physics.add.group();
  [800, 1400, 2200, 3000, 3800].forEach(x => {
    let enemy = gameEnemies.create(x, 380, 'gameEnemy');
    enemy.setVelocityX(100);
    enemy.setBounce(1);
    enemy.setCollideWorldBounds(true);
  });

  workEnemies = this.physics.add.group();
  [1200, 2000, 2800, 3600, 4400].forEach(x => {
    let enemy = workEnemies.create(x, 380, 'workEnemy');
    enemy.hits = 2;
    enemy.setVelocityX(120);
    enemy.setBounce(1);
    enemy.setCollideWorldBounds(true);
  });

  aliens = this.physics.add.group();
  [1600, 2600, 3400, 4200].forEach(x => {
    let alien = aliens.create(x, 380, 'alien');
    alien.setCollideWorldBounds(true);
  });

  this.physics.add.collider(gameEnemies, platforms);
  this.physics.add.collider(workEnemies, platforms);
  this.physics.add.collider(aliens, platforms);

  this.physics.add.overlap(player, gameEnemies, hitGameEnemy, null, this);
  this.physics.add.overlap(player, workEnemies, hitWorkEnemy, null, this);
  this.physics.add.overlap(player, aliens, hitAlien, null, this);

  // ================= BALAS =================

  alienBullets = this.physics.add.group();
  this.physics.add.overlap(player, alienBullets, hitByBullet, null, this);

 this.time.addEvent({
  delay: 3500, // más lento
  callback: () => {

    aliens.children.iterate(alien => {

      if (!alien.active) return;

      // 📷 Verificar si está dentro de la cámara
      let cam = this.cameras.main;
      let inView =
        alien.x > cam.scrollX &&
        alien.x < cam.scrollX + cam.width;

      if (!inView) return;

      // 🎯 Opcional: solo si el jugador está cerca
      if (Phaser.Math.Distance.Between(player.x, player.y, alien.x, alien.y) < 500) {
        shootAlien(alien);
      }

    });

  },
  loop: true
});


  // ================= HIELO =================

  iceBalls = this.physics.add.group();
  this.physics.add.overlap(player, iceBalls, hitIceBall, null, this);

 this.time.addEvent({
  delay: 2000, // empieza después de 2 segundos
  callback: spawnIceBalanced,
  callbackScope: this,
  loop: true
});


  this.physics.add.collider(iceBalls, platforms, (ball) => {
  ball.destroy();
});


  // ================= META =================

  goalGirl = this.physics.add.sprite(4800, 380, 'goalGirl');
  goalGirl.setImmovable(true);
  goalGirl.body.allowGravity = false;

  this.physics.add.overlap(player, goalGirl, reachGoal, null, this);

  // ================= VIDAS =================

  for (let i = 0; i < lives; i++) {
    let heart = this.add.image(30 + i * 40, 30, 'heart');
    heart.setScrollFactor(0);
    hearts.push(heart);
  }
}

// ================= UPDATE =================

function update() {

  if (isGameOver) {
    if (Phaser.Input.Keyboard.JustDown(restartKey)) {
      this.scene.restart();
    }
    return;
  }

  if (stunned) return;

  if (cursors.left.isDown) {
    player.setVelocityX(-speed);
    player.setFlipX(true);
  } else if (cursors.right.isDown) {
    player.setVelocityX(speed);
    player.setFlipX(false);
  } else {
    player.setVelocityX(0);
  }

 // Resetear saltos cuando toca el suelo
if (player.body.touching.down) {
  jumpCount = 0;
}

// Salto doble
if (Phaser.Input.Keyboard.JustDown(cursors.up) && jumpCount < maxJumps) {
  player.setVelocityY(-jumpForce);
  jumpCount++;
}

  if (cursors.down.isDown && !player.body.touching.down) {
    player.setVelocityY(fastFallSpeed);
  }
}

// ================= FUNCIONES =================

function loseLife() {
  if (isGameOver) return;

  lives--;
  hearts[lives].setVisible(false);

  if (lives <= 0) {
    gameOver();
  }
}

function gameOver() {
  isGameOver = true;
  currentScene.physics.pause();
  player.setTint(0xff0000);

  currentScene.add.text(
    currentScene.cameras.main.scrollX + 400,
    200,
    'GAME OVER 💔',
    { fontSize: '40px', fill: '#ff4d6d' }
  ).setOrigin(0.5);

  currentScene.add.text(
    currentScene.cameras.main.scrollX + 400,
    260,
    'Presiona R para reiniciar',
    { fontSize: '18px', fill: '#555' }
  ).setOrigin(0.5);
}

function shootAlien(alien) {
  let bullet = alienBullets.create(alien.x, alien.y, 'bullet');
  bullet.setVelocityX(-300);
  bullet.body.allowGravity = false;
}

function hitGameEnemy(player, enemy) {
  if (player.body.velocity.y > 0 && player.y < enemy.y) {
    enemy.disableBody(true, true);
    player.setVelocityY(-300);
  } else {
    stunned = true;
    loseLife();
    setTimeout(() => stunned = false, 800);
  }
}

function hitWorkEnemy(player, enemy) {
  if (player.body.velocity.y > 0 && player.y < enemy.y) {
    enemy.hits--;
    player.setVelocityY(-300);
    if (enemy.hits <= 0) enemy.disableBody(true, true);
  } else {
    stunned = true;
    loseLife();
    setTimeout(() => stunned = false, 800);
  }
}

function hitAlien(player, enemy) {
  if (player.body.velocity.y > 0 && player.y < enemy.y) {
    enemy.disableBody(true, true);
    player.setVelocityY(-300);
  } else {
    stunned = true;
    loseLife();
    setTimeout(() => stunned = false, 800);
  }
}

function hitByBullet(player, bullet) {
  bullet.destroy();
  loseLife();
}

function hitIceBall(player, ball) {
  ball.destroy();
  loseLife();
}

function reachGoal(player, goal) {

  if (hasWon || isGameOver) return;

  hasWon = true;
  currentScene.physics.pause();

  const cam = currentScene.cameras.main;

  player.setVelocity(0);
  player.body.enable = false;

  // 🎵 Música
  let music = currentScene.sound.add('loveMusic', {
    volume: 0.5,
    loop: false
  });
  music.play();

  cam.stopFollow();
  cam.setBackgroundColor('#ffd6e0');

  // 💕 Primero mover al jugador junto a ella
  currentScene.tweens.add({
    targets: player,
    x: goal.x - 40,
    duration: 800,
    ease: 'Power2',
    onComplete: () => {

      // 📍 AHORA que ya están juntos calculamos centro real
      const midX = (player.x + goal.x) / 2;
      const midY = (player.y + goal.y) / 2;

      // 🎥 Mover cámara al centro
      cam.pan(midX, midY, 1000, 'Power2');

      // 🎥 Luego hacer zoom
      currentScene.time.delayedCall(1000, () => {
        cam.zoomTo(1.5, 1500);
      });

      // 💗 Partículas
      currentScene.add.particles(
        goal.x,
        goal.y - 40,
        'heartParticle',
        {
          speed: { min: -100, max: 100 },
          angle: { min: 0, max: 360 },
          scale: { start: 0.3, end: 0 },
          lifespan: 1500,
          frequency: 200
        }
      );

      // 💌 Texto después de zoom completo
      currentScene.time.delayedCall(3000, () => {

        const centerX = cam.centerX;
        const centerY = cam.centerY;

        let message = currentScene.add.text(
          centerX,
          cam.height + 100,
          'Lo lograste 💖\nNada me detiene de llegar a ti.\nFeliz San Valentín 💋',
          {
            fontSize: '28px',
            fill: '#ff4d88',
            align: 'center'
          }
        ).setOrigin(0.5);

        message.setScrollFactor(0);

        currentScene.tweens.add({
          targets: message,
          y: centerY - 40,
          duration: 1200,
          ease: 'Back.Out'
        });

        currentScene.time.delayedCall(1500, () => {

          let restartButton = currentScene.add.text(
            centerX,
            centerY + 60,
            'Jugar otra vez 💖',
            {
              fontSize: '22px',
              fill: '#d63384',
              backgroundColor: '#ffffff',
              padding: { x: 15, y: 8 }
            }
          ).setOrigin(0.5);

          restartButton.setScrollFactor(0);
          restartButton.setAlpha(0);
          restartButton.setInteractive();

          currentScene.tweens.add({
            targets: restartButton,
            alpha: 1,
            duration: 800
          });

          restartButton.on('pointerdown', () => {
            currentScene.scene.restart();
          });

        });

      });

    }
  });

}


function spawnIceBalanced() {

  if (isGameOver || hasWon) return;

  let cam = currentScene.cameras.main;

  let minX = cam.scrollX;
  let maxX = cam.scrollX + cam.width;

  let x;

  // Evita que aparezca demasiado cerca
  do {
    x = Phaser.Math.Between(minX, maxX);
  }
  while (Math.abs(x - player.x) < 80);

  let ball = iceBalls.create(x, 0, 'ice');
  //ball.setVelocityY(380);
  ball.setVelocityY(Phaser.Math.Between(250, 320));


  // Ajuste dinámico según progreso
  //let progress = player.x / 5000;

  //if (progress > 0.6) {
  //  ball.setVelocityY(450); // más difícil al final
 // }

}

