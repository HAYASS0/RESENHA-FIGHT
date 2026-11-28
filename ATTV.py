import pygame
import os
import math

# Inicializar Pygame
pygame.init()

# Configurações
WIDTH, HEIGHT = 800, 600
screen = pygame.display.set_mode((WIDTH, HEIGHT))
pygame.display.set_caption("Gerador de Sprites de Luta")

# Cores
WHITE = (255, 255, 255)
BLACK = (0, 0, 0)
RED = (255, 0, 0)
BLUE = (0, 0, 255)
GREEN = (0, 255, 0)

# Diretório para salvar sprites
if not os.path.exists("sprites"):
    os.makedirs("sprites")

class FighterSprite:
    def __init__(self):
        self.x = WIDTH // 2
        self.y = HEIGHT // 2
        self.size = 50
        self.color = RED
        self.animations = {
            "idle": self.idle_animation,
            "punch": self.punch_animation,
            "kick": self.kick_animation,
            "walk": self.walk_animation,
            "jump": self.jump_animation
        }
        self.current_animation = "idle"
        self.frame = 0
        self.max_frames = 10
        self.save_frames = False
        self.sprite_count = 0
    
    def idle_animation(self):
        # Animação básica de idle (ocioso)
        arm_sway = math.sin(self.frame * 0.2) * 5
        return [
            # Cabeça
            (self.x, self.y - 30, self.size // 2, self.size // 2),
            # Corpo
            (self.x - 15, self.y - 15, 30, 40),
            # Braço esquerdo
            (self.x - 25, self.y - 10 + arm_sway, 15, 10),
            # Braço direito
            (self.x + 10, self.y - 10 - arm_sway, 15, 10),
            # Perna esquerda
            (self.x - 15, self.y + 25, 10, 20),
            # Perna direita
            (self.x + 5, self.y + 25, 10, 20)
        ]
    
    def punch_animation(self):
        # Animação de soco
        punch_progress = min(self.frame / self.max_frames, 1)
        punch_extend = punch_progress * 30
        
        return [
            # Cabeça
            (self.x, self.y - 30, self.size // 2, self.size // 2),
            # Corpo
            (self.x - 15, self.y - 15, 30, 40),
            # Braço esquerdo (que soca)
            (self.x - 25 - punch_extend, self.y - 10, 15 + punch_extend, 10),
            # Braço direito (recolhido)
            (self.x + 10, self.y - 5, 15, 5),
            # Perna esquerda
            (self.x - 15, self.y + 25, 10, 20),
            # Perna direita
            (self.x + 5, self.y + 25, 10, 20)
        ]
    
    def kick_animation(self):
        # Animação de chute
        kick_progress = min(self.frame / self.max_frames, 1)
        kick_height = -20 * math.sin(kick_progress * math.pi)
        kick_extend = 30 * kick_progress
        
        return [
            # Cabeça
            (self.x, self.y - 30, self.size // 2, self.size // 2),
            # Corpo
            (self.x - 15, self.y - 15, 30, 40),
            # Braço esquerdo
            (self.x - 25, self.y - 10, 15, 10),
            # Braço direito
            (self.x + 10, self.y - 10, 15, 10),
            # Perna esquerda (que chuta)
            (self.x - 15 - kick_extend, self.y + 25 + kick_height, 10 + kick_extend, 20),
            # Perna direita
            (self.x + 5, self.y + 25, 10, 20)
        ]
    
    def walk_animation(self):
        # Animação de caminhada
        walk_sway = math.sin(self.frame * 0.5) * 15
        arm_sway = math.sin(self.frame * 0.5) * 10
        leg_sway = math.sin(self.frame * 0.5) * 5
        
        return [
            # Cabeça
            (self.x + walk_sway / 2, self.y - 30, self.size // 2, self.size // 2),
            # Corpo
            (self.x - 15 + walk_sway / 2, self.y - 15, 30, 40),
            # Braço esquerdo
            (self.x - 25 + walk_sway / 2, self.y - 10 + arm_sway, 15, 10),
            # Braço direito
            (self.x + 10 + walk_sway / 2, self.y - 10 - arm_sway, 15, 10),
            # Perna esquerda
            (self.x - 15 + walk_sway / 2, self.y + 25 - leg_sway, 10, 20 + leg_sway),
            # Perna direita
            (self.x + 5 + walk_sway / 2, self.y + 25 + leg_sway, 10, 20 - leg_sway)
        ]
    
    def jump_animation(self):
        # Animação de pulo
        jump_progress = min(self.frame / self.max_frames, 1)
        jump_height = -50 * math.sin(jump_progress * math.pi)
        crouch = 10 * math.sin(jump_progress * 2 * math.pi)
        
        return [
            # Cabeça
            (self.x, self.y - 30 + jump_height, self.size // 2, self.size // 2),
            # Corpo
            (self.x - 15, self.y - 15 + jump_height, 30, 40 - crouch),
            # Braço esquerdo
            (self.x - 25, self.y - 10 + jump_height - crouch/2, 15, 10 + crouch),
            # Braço direito
            (self.x + 10, self.y - 10 + jump_height - crouch/2, 15, 10 + crouch),
            # Perna esquerda
            (self.x - 15, self.y + 25 + jump_height + crouch, 10, 20 - crouch),
            # Perna direita
            (self.x + 5, self.y + 25 + jump_height + crouch, 10, 20 - crouch)
        ]
    
    def update(self):
        self.frame += 1
        if self.frame > self.max_frames:
            self.frame = 0
            if self.save_frames:
                self.save_frames = False
                print(f"Sprites salvos na pasta 'sprites'!")
    
    def draw(self, surface):
        body_parts = self.animations[self.current_animation]()
        
        # Desenhar cada parte do corpo
        for part in body_parts:
            pygame.draw.rect(surface, self.color, pygame.Rect(part))
        
        # Se estiver salvando frames, salvar a imagem
        if self.save_frames:
            # Criar uma superfície temporária com fundo transparente
            sprite_surface = pygame.Surface((100, 100), pygame.SRCALPHA)
            # Desenhar o personagem centralizado
            for part in body_parts:
                adjusted_part = (part[0] - self.x + 50, part[1] - self.y + 50, part[2], part[3])
                pygame.draw.rect(sprite_surface, self.color, pygame.Rect(adjusted_part))
            
            # Salvar a imagem
            pygame.image.save(sprite_surface, f"sprites/sprite_{self.current_animation}_{self.sprite_count}.png")
            self.sprite_count += 1
    
    def set_animation(self, animation_name):
        if animation_name in self.animations:
            self.current_animation = animation_name
            self.frame = 0

# Criar o personagem
fighter = FighterSprite()

# Loop principal
running = True
clock = pygame.time.Clock()

while running:
    screen.fill(WHITE)
    
    for event in pygame.event.get():
        if event.type == pygame.QUIT:
            running = False
        elif event.type == pygame.KEYDOWN:
            if event.key == pygame.K_1:
                fighter.set_animation("idle")
            elif event.key == pygame.K_2:
                fighter.set_animation("punch")
            elif event.key == pygame.K_3:
                fighter.set_animation("kick")
            elif event.key == pygame.K_4:
                fighter.set_animation("walk")
            elif event.key == pygame.K_5:
                fighter.set_animation("jump")
            elif event.key == pygame.K_s:
                fighter.save_frames = True
                fighter.sprite_count = 0
                print("Iniciando salvamento de sprites...")
    
    fighter.update()
    fighter.draw(screen)
    
    # Instruções
    font = pygame.font.SysFont(None, 24)
    instructions = [
        "1: Idle (Ocioso)",
        "2: Punch (Soco)",
        "3: Kick (Chute)",
        "4: Walk (Andar)",
        "5: Jump (Pular)",
        "S: Salvar sprites da animação atual"
    ]
    
    for i, text in enumerate(instructions):
        text_surface = font.render(text, True, BLACK)
        screen.blit(text_surface, (10, 10 + i * 25))
    
    pygame.display.flip()
    clock.tick(10)  # 10 FPS para animação mais lenta

pygame.quit()