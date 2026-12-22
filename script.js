"""
10×10 连五棋 AI - 基于极大极小算法与 Alpha-Beta 剪枝
作者：2662406008史烺
课程：AI 概论
"""

from js import document, setTimeout
from pyodide.ffi import create_proxy
import random


# ============== 游戏状态 ==============

BOARD_SIZE = 10
WIN_LENGTH = 5

class GameState:
    def __init__(self):
        self.board = [''] * (BOARD_SIZE * BOARD_SIZE)
        self.player = 'X'
        self.human = 'X'
        self.ai = 'O'
        self.difficulty = 'hard'
        self.game_over = False
        self.scores = {'X': 0, 'O': 0, 'draw': 0}
        self.ai_thinking = False


state = GameState()


# ============== 胜利组合（动态生成） ==============

def generate_win_lines():
    lines = []
    # 横向
    for r in range(BOARD_SIZE):
        for c in range(BOARD_SIZE - WIN_LENGTH + 1):
            lines.append([r * BOARD_SIZE + c + i for i in range(WIN_LENGTH)])
    # 纵向
    for c in range(BOARD_SIZE):
        for r in range(BOARD_SIZE - WIN_LENGTH + 1):
            lines.append([(r + i) * BOARD_SIZE + c for i in range(WIN_LENGTH)])
    # 主对角线
    for r in range(BOARD_SIZE - WIN_LENGTH + 1):
        for c in range(BOARD_SIZE - WIN_LENGTH + 1):
            lines.append([(r + i) * BOARD_SIZE + (c + i) for i in range(WIN_LENGTH)])
    # 副对角线
    for r in range(BOARD_SIZE - WIN_LENGTH + 1):
        for c in range(WIN_LENGTH - 1, BOARD_SIZE):
            lines.append([(r + i) * BOARD_SIZE + (c - i) for i in range(WIN_LENGTH)])
    return lines

WIN_LINES = generate_win_lines()


# ============== 游戏逻辑 ==============

def check_winner(board):
    for line in WIN_LINES:
        first = board[line[0]]
        if first and all(board[i] == first for i in line):
            return first
    return None


def get_win_line(board):
    for line in WIN_LINES:
        first = board[line[0]]
        if first and all(board[i] == first for i in line):
            return line
    return None


def is_board_full(board):
    return all(cell != '' for cell in board)


def get_empty_cells(board):
    return [i for i, cell in enumerate(board) if cell == '']
# ============== AI 核心：带深度限制的极大极小 ==============

def evaluate_line(line, board, player):
    """评估一条线上 player 的得分"""
    opponent = 'O' if player == 'X' else 'X'
    player_count = sum(1 for i in line if board[i] == player)
    opponent_count = sum(1 for i in line if board[i] == opponent)
    empty_count = WIN_LENGTH - player_count - opponent_count

    if player_count == WIN_LENGTH:
        return 100000
    if opponent_count == WIN_LENGTH:
        return -100000
    if player_count > 0 and opponent_count == 0:
        return player_count ** 2
    if opponent_count > 0 and player_count == 0:
        return -(opponent_count ** 2)
    return 0


def evaluate_board(board, ai_player, human_player):
    """启发式评估整个棋盘"""
    score = 0
    for line in WIN_LINES:
        score += evaluate_line(line, board, ai_player)
        score += evaluate_line(line, board, human_player)
    return score


def get_candidate_moves(board, radius=2):
    """只考虑已有棋子周围 radius 格内的空位"""
    candidates = set()
    for i, cell in enumerate(board):
        if cell != '':
            row, col = divmod(i, BOARD_SIZE)
            for dr in range(-radius, radius + 1):
                for dc in range(-radius, radius + 1):
                    nr, nc = row + dr, col + dc
                    if 0 <= nr < BOARD_SIZE and 0 <= nc < BOARD_SIZE:
                        ni = nr * BOARD_SIZE + nc
                        if board[ni] == '':
                            candidates.add(ni)
    if not candidates:
        candidates = set(get_empty_cells(board))
    return list(candidates)


def minimax(board, depth, is_maximizing, alpha, beta, ai_player, human_player, max_depth=3):
    winner = check_winner(board)
    if winner == ai_player:
        return 100000 - depth
    if winner == human_player:
        return -100000 + depth
    if is_board_full(board) or depth >= max_depth:
        return evaluate_board(board, ai_player, human_player)

    candidates = get_candidate_moves(board)

    if is_maximizing:
        max_eval = float('-inf')
        for cell in candidates:
            board[cell] = ai_player
            eval_score = minimax(board, depth + 1, False, alpha, beta, ai_player, human_player, max_depth)
            board[cell] = ''
            max_eval = max(max_eval, eval_score)
            alpha = max(alpha, eval_score)
            if beta <= alpha:
                break
        return max_eval
    else:
        min_eval = float('inf')
        for cell in candidates:
            board[cell] = human_player
            eval_score = minimax(board, depth + 1, True, alpha, beta, ai_player, human_player, max_depth)
            board[cell] = ''
            min_eval = min(min_eval, eval_score)
            beta = min(beta, eval_score)
            if beta <= alpha:
                break
        return min_eval


def find_best_move(board, ai_player, human_player):
    best_score = float('-inf')
    best_move = None
    candidates = get_candidate_moves(board)

    for cell in candidates:
        board[cell] = ai_player
        score = minimax(board, 0, False, float('-inf'), float('inf'), ai_player, human_player)
        board[cell] = ''
        if score > best_score:
            best_score = score
            best_move = cell

    return best_move


def get_ai_move():
    empty = get_empty_cells(state.board)
    if not empty:
        return None

    if state.difficulty == 'easy':
        return random.choice(empty)
    elif state.difficulty == 'medium':
        if random.random() < 0.7:
            return find_best_move(state.board, state.ai, state.human)
        else:
            return random.choice(empty)
    else:
        return find_best_move(state.board, state.ai, state.human)
# ============== UI 交互 ==============

def render_board():
    board_div = document.getElementById('board')
    board_div.innerHTML = ''

    for i in range(BOARD_SIZE * BOARD_SIZE):
        cell = document.createElement('div')
        cell.className = 'cell'
        cell.id = f'cell-{i}'

        if state.board[i]:
            cell.classList.add('occupied', state.board[i].lower())
            cell.innerText = state.board[i]

        cell.addEventListener('click', create_proxy(on_cell_click))
        board_div.appendChild(cell)


def update_status(text):
    document.getElementById('status-text').innerText = text


def update_score():
    score_text = f"你: {state.scores['X']}  AI: {state.scores['O']}  平局: {state.scores['draw']}"
    document.getElementById('score-text').innerText = score_text


def highlight_win(line):
    for i in line:
        cell = document.getElementById(f'cell-{i}')
        if cell:
            cell.classList.add('win-line')


def on_cell_click(event):
    if state.game_over or state.ai_thinking:
        return

    cell_id = event.target.id
    if not cell_id or not cell_id.startswith('cell-'):
        return

    index = int(cell_id.split('-')[1])

    if state.board[index] != '':
        return

    # 人类落子
    state.board[index] = state.human
    render_board()

    # 检查胜负
    winner = check_winner(state.board)
    if winner:
        end_game(winner)
        return
    if is_board_full(state.board):
        end_game('draw')
        return

    # AI 回合
    state.ai_thinking = True
    update_status("AI 思考中...")

    def ai_turn():
        move = get_ai_move()
        if move is not None:
            state.board[move] = state.ai
        state.ai_thinking = False
        render_board()

        winner = check_winner(state.board)
        if winner:
            end_game(winner)
            return
        if is_board_full(state.board):
            end_game('draw')
            return

        update_status("你的回合 (X)")

    setTimeout(create_proxy(ai_turn), 100)


def end_game(result):
    state.game_over = True
    modal = document.getElementById('result-modal')
    modal_text = document.getElementById('modal-text')

    if result == 'draw':
        modal_text.innerText = "平局！"
        state.scores['draw'] += 1
        update_status("平局！")
    elif result == state.human:
        modal_text.innerText = " 你赢了！"
        state.scores['X'] += 1
        update_status("你赢了！")
        win_line = get_win_line(state.board)
        if win_line:
            highlight_win(win_line)
    else:
        modal_text.innerText = " AI 赢了"
        state.scores['O'] += 1
        update_status("AI 赢了")
        win_line = get_win_line(state.board)
        if win_line:
            highlight_win(win_line)

    update_score()
    modal.classList.remove('hidden')


def restart_game():
    state.board = [''] * (BOARD_SIZE * BOARD_SIZE)
    state.game_over = False
    state.ai_thinking = False
    render_board()
    update_status("你的回合 (X)")
    document.getElementById('result-modal').classList.add('hidden')


def clear_scores():
    state.scores = {'X': 0, 'O': 0, 'draw': 0}
    update_score()


def change_difficulty(event):
    state.difficulty = event.target.value


def init_game():
    render_board()
    update_score()
    update_status("你的回合 (X)")

    # 绑定按钮事件
    document.getElementById('restart-btn').addEventListener('click', create_proxy(lambda e: restart_game()))
    document.getElementById('clear-btn').addEventListener('click', create_proxy(lambda e: clear_scores()))
    document.getElementById('difficulty').addEventListener('change', create_proxy(change_difficulty))
    document.getElementById('modal-close').addEventListener('click', create_proxy(lambda e: restart_game()))


# 启动游戏
init_game()

