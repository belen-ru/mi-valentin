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
  //player
  this.load.spritesheet('player', 'assets/player.png', {
  frameWidth: 36,
  frameHeight: 36
});


  // work
this.load.spritesheet('workEnemy', 'assets/work.png', {
  frameWidth: 32,
  frameHeight: 32
});

// game
this.load.spritesheet('gameEnemy', 'assets/game.png', {
  frameWidth: 32,
  frameHeight: 32
});

//alien
this.load.spritesheet('alienEnemy', 'assets/alien.png', {
  frameWidth: 32,
  frameHeight: 32
});

//grabizo
this.load.spritesheet('ice', 'assets/ice.png', {
  frameWidth: 32,
  frameHeight: 32
});

this.load.spritesheet('heart', 'assets/heart.png', {
  frameWidth: 32,
  frameHeight: 32
});

this.load.spritesheet('goalGirl', 'assets/you.png', {
  frameWidth: 36,
  frameHeight: 36
});


this.load.audio('bgMusic', 'assets/bg.mp3');

  
  this.load.image('bullet', 'assets/bullet.png');
  
  
  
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

  let ground = this.add.rectangle(i + 400, 430, 800, 40, 0x27ae60);
  this.physics.add.existing(ground, true); // true = estático
  platforms.add(ground);

}


 platforms.create(900, 350).setTint(0xff8c00);
platforms.create(1300, 300).setTint(0xff8c00);
platforms.create(1700, 380).setTint(0xff8c00);
platforms.create(2100, 250).setTint(0xff8c00);
platforms.create(2600, 320).setTint(0xff8c00);
platforms.create(3100, 280).setTint(0xff8c00);
platforms.create(3600, 350).setTint(0xff8c00);
platforms.create(4100, 300).setTint(0xff8c00);
platforms.create(4600, 260).setTint(0xff8c00);


  // Player
  player = this.physics.add.sprite(100, 300, 'player');
  player.setScale(3);
  player.setCollideWorldBounds(true);
  this.physics.add.collider(player, platforms);

  this.cameras.main.startFollow(player);

  cursors = this.input.keyboard.createCursorKeys();
  restartKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.R);

  // ================= ENEMIGOS =================

 

  workEnemies = this.physics.add.group();
  [1200, 2000, 2800, 3600, 4400].forEach(x => {
    let enemy = workEnemies.create(x, 380, 'workEnemy');
    enemy.setScale(3);
   // Ajustar tamaño real del cuerpo (más pequeño que el sprite)
enemy.body.setSize(20, 26);

// Ajustar posición del body dentro del sprite
enemy.body.setOffset(6, 5);
    //enemy.body.setOffset(0, -8);


    enemy.hits = 2;
    enemy.setVelocityX(120);
    enemy.setBounce(1);
    enemy.setCollideWorldBounds(true);
    enemy.anims.play('work', true);

  });

  gameEnemies = this.physics.add.group();
  [1500, 2500, 3500, 4500].forEach(x => {

  let enemy = gameEnemies.create(x, 380, 'gameEnemy');

  enemy.setScale(3);

  enemy.body.setSize(20, 26);
  enemy.body.setOffset(6, 5);

  enemy.setVelocityX(-100);
  enemy.setBounce(1);
  enemy.setCollideWorldBounds(true);

  enemy.hits = 1;

  enemy.anims.play('game', true);
});





 aliens = this.physics.add.group();

[1600, 2600, 3400, 4200].forEach(x => {

  let alien = aliens.create(x, 380, 'alienEnemy');

  alien.setScale(3);

  alien.body.setSize(20, 26);
  alien.body.setOffset(6, 5);

  alien.setImmovable(true);
  alien.body.allowGravity = false;
  alien.setFlipX(true);


  alien.anims.play('alien', true);
});


  this.physics.add.collider(gameEnemies, platforms);
  this.physics.add.collider(workEnemies, platforms);
  this.physics.add.collider(aliens, platforms);
  this.physics.add.collider(gameEnemies, platforms);
  




  this.physics.add.overlap(player, gameEnemies, hitGameEnemy, null, this);
  this.physics.add.overlap(player, workEnemies, hitWorkEnemy, null, this);
  this.physics.add.overlap(player, aliens, hitAlien, null, this);

  this.anims.create({
  key: 'alien',
  frames: this.anims.generateFrameNumbers('alienEnemy', { start: 0, end: 2 }),
  frameRate: 6,
  repeat: -1
});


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

goalGirl = this.physics.add.sprite(4800, 370, 'goalGirl');



goalGirl.setScale(3); // 🔥 ESTA LÍNEA ES LA IMPORTANTE

goalGirl.play('youIdle');

goalGirl.body.setSize(24, 30);
goalGirl.body.setOffset(6, 6);

  goalGirl.setImmovable(true);
  goalGirl.body.allowGravity = false;

  this.physics.add.overlap(player, goalGirl, reachGoal, null, this);

  // ================= VIDAS =================

  for (let i = 0; i < lives; i++) {
    let heart = this.add.sprite(30 + i * 40, 30, 'heart');
  heart.play('heartBeat');

    heart.setScrollFactor(0);
    hearts.push(heart);
  }

this.anims.create({
  key: 'work',
  frames: this.anims.generateFrameNumbers('workEnemy', {
    start: 0,
    end: 4
  }),
  frameRate: 12,
  repeat: -1
  
});

this.anims.create({
  key: 'game',
  frames: this.anims.generateFrameNumbers('gameEnemy', {
    start: 0,
    end: 3
  }),
  frameRate: 8,
  repeat: -1
});

this.anims.create({
  key: 'playerWalk',
  frames: this.anims.generateFrameNumbers('player', {
    start: 0,
    end: 4
  }),
  frameRate: 10,
  repeat: -1
});

this.anims.create({
  key: 'playerIdle',
  frames: [{ key: 'player', frame: 0 }],
  frameRate: 1
});

this.anims.create({
  key: 'iceSpin',
  frames: this.anims.generateFrameNumbers('ice', {
    start: 0,
    end: 1
  }),
  frameRate: 4,
  repeat: -1
});

this.anims.create({
  key: 'heartBeat',
  frames: this.anims.generateFrameNumbers('heart', {
    start: 0,
    end: 2
  }),
  frameRate: 4,
  repeat: -1
});

this.anims.create({
  key: 'youIdle',
  frames: this.anims.generateFrameNumbers('goalGirl', {
    start: 0,
    end: 1
  }),
  frameRate: 3,
  repeat: -1
});


this.bgMusic = this.sound.add('bgMusic', {
  loop: true,
  volume: 0.5
});

this.bgMusic.play();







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

//moviemiento
if (cursors.left.isDown) {
  player.setVelocityX(-speed);
  player.setScale(-3, 3); // ← escala negativa para voltear

  if (player.anims.currentAnim?.key !== 'playerWalk') {
    player.anims.play('playerWalk');
  }

} else if (cursors.right.isDown) {
  player.setVelocityX(speed);
  player.setScale(3, 3); // ← normal

  if (player.anims.currentAnim?.key !== 'playerWalk') {
    player.anims.play('playerWalk');
  }

} else {
  player.setVelocityX(0);

  if (player.anims.currentAnim?.key !== 'playerIdle') {
    player.anims.play('playerIdle');
  }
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

  workEnemies.children.iterate(enemy => {
  if (enemy.body.velocity.x > 0) {
    enemy.setFlipX(false);
  } else if (enemy.body.velocity.x < 0) {
    enemy.setFlipX(true);
  }
});

gameEnemies.children.iterate(enemy => {
  if (!enemy.active) return;

  if (enemy.body.velocity.x > 0) {
    enemy.setFlipX(false);
  } else if (enemy.body.velocity.x < 0) {
    enemy.setFlipX(true);
  }
});

}

// ================= FUNCIONES =================

function loseLife() {
  if (isGameOver) return;

  lives--;

  currentScene.tweens.add({
    targets: hearts[lives],
    scale: 1.5,
    alpha: 0,
    duration: 300,
    onComplete: () => {
      hearts[lives].setVisible(false);
      hearts[lives].setScale(1);
      hearts[lives].setAlpha(1);
    }
  });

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
    'INTENTALO OTRA VEZ💔',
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

  // Detener música normal
if (currentScene.bgMusic) {
  currentScene.bgMusic.stop();
}

// Reproducir música final
currentScene.loveMusic = currentScene.sound.add('loveMusic', {
  loop: false,
  volume: 0.6
});

currentScene.loveMusic.play();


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

      // Cuando termine el zoom, centrar EXACTAMENTE
currentScene.time.delayedCall(1500, () => {
  cam.centerOn(midX, midY);
});


      // 🎥 Mover cámara al centro
    // Primero zoom
cam.zoomTo(1.5, 1500);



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
          'Llegaste💖\n.\nFeliz San Valentín mi corazón.\nTe amo.',
          {
            fontSize: '28px',
            fill: '#FF2A00',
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
  cam.width - 20,
  cam.height - 20,
  'Jugar otra vez 💖',
  {
    fontSize: '22px',
    fill: '#d63384',
    backgroundColor: '#ffffff',
    padding: { x: 15, y: 8 }
  }
);

restartButton.setOrigin(1, 1); // esquina inferior derecha
restartButton.setScrollFactor(0); // fijo en pantalla
restartButton.setAlpha(0);
restartButton.setInteractive();


          //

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
  ball.anims.play('iceSpin', true);

  //ball.setVelocityY(380);
  ball.setVelocityY(Phaser.Math.Between(250, 320));


  // Ajuste dinámico según progreso
  //let progress = player.x / 5000;

  //if (progress > 0.6) {
  //  ball.setVelocityY(450); // más difícil al final
 // }

}