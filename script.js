"""
井字棋 AI - 基于极大极小算法与 Alpha-Beta 剪枝
作者：2662406008史烺
课程：AI 概论
"""

from js import document, setTimeout
import random


# ============== 游戏状态 ==============

class GameState:
    def __init__(self):
        self.board = [''] * 9  # 棋盘状态
        self.player = 'X'  # 当前玩家
        self.human = 'X'  # 人类玩家
        self.ai = 'O'  # AI 玩家
        self.difficulty = 'hard'  # 难度
        self.game_over = False
        self.scores = {'X': 0, 'O': 0, 'draw': 0}


state = GameState()

# 所有胜利组合
WIN_LINES = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],  # 行
    [0, 3, 6], [1, 4, 7], [2, 5, 8],  # 列
    [0, 4, 8], [2, 4, 6]  # 对角线
]


# ============== 游戏逻辑 ==============

def check_winner(board):
    """检查胜负，返回获胜方或 None"""
    for line in WIN_LINES:
        a, b, c = line
        if board[a] and board[a] == board[b] == board[c]:
            return board[a]
    return None


def get_win_line(board):
    """获取胜利连线（用于高亮）"""
    for line in WIN_LINES:
        a, b, c = line
        if board[a] and board[a] == board[b] == board[c]:
            return line
    return None


def is_board_full(board):
    """棋盘是否已满"""
    return all(cell != '' for cell in board)


def get_empty_cells(board):
    """获取所有空位"""
    return [i for i, cell in enumerate(board) if cell == '']


# ============== AI 核心：极大极小算法 ==============

def minimax(board, depth, is_maximizing, alpha, beta, ai_player, human_player):
    """
    极大极小搜索 + Alpha-Beta 剪枝

    参数：
        board: 当前棋盘状态
        depth: 当前搜索深度
        is_maximizing: 是否是最大化玩家（AI）的回合
        alpha: Alpha 值（最大化玩家的下界）
        beta: Beta 值（最小化玩家的上界）
        ai_player: AI 的棋子
        human_player: 人类的棋子

    返回：
        评估分数
    """
    winner = check_winner(board)

    # 终止条件
    if winner == ai_player:
        return 10 - depth  # 越早赢越好
    if winner == human_player:
        return depth - 10  # 越晚输越好
    if is_board_full(board):
        return 0  # 平局

    if is_maximizing:
        # AI 的回合：最大化分数
        max_eval = float('-inf')
        for cell in get_empty_cells(board):
            board[cell] = ai_player
            eval_score = minimax(board, depth + 1, False, alpha, beta, ai_player, human_player)
            board[cell] = ''  # 回溯
            max_eval = max(max_eval, eval_score)
            alpha = max(alpha, eval_score)
            if beta <= alpha:
                break  # Beta 剪枝
        return max_eval
    else:
        # 人类的回合：最小化分数
        min_eval = float('inf')
        for cell in get_empty_cells(board):
            board[cell] = human_player
            eval_score = minimax(board, depth + 1, True, alpha, beta, ai_player, human_player)
            board[cell] = ''  # 回溯
            min_eval = min(min_eval, eval_score)
            beta = min(beta, eval_score)
            if beta <= alpha:
                break  # Alpha 剪枝
        return min_eval


def find_best_move(board, ai_player, human_player):
    """找到 AI 的最优落子位置"""
    best_score = float('-inf')
    best_move = None

    for cell in get_empty_cells(board):
        board[cell] = ai_player
        score = minimax(board, 0, False, float('-inf'), float('inf'), ai_player, human_player)
        board[cell] = ''

        if score > best_score:
            best_score = score
            best_move = cell

    return best_move


def get_ai_move():
    """根据难度获取 AI 的落子位置"""
    empty = get_empty_cells(state.board)

    if state.difficulty == 'easy':
        # 简单：完全随机
        return random.choice(empty)

    elif state.difficulty == 'medium':
        # 中等：70% 最优，30% 随机
        if random.random() < 0.7:
            return find_best_move(state.board, state.ai, state.human)
        else:
            return random.choice(empty)

    else:  # hard
        # 困难：100% 最优
        return find_best_move(state.board, state.ai, state.human)


# ============== UI 交互 ==============

def render_board():
    """渲染棋盘"""
    board_div = document.getElementById('board')
    board_div.innerHTML = ''

    for i in range(9):
        cell = document.createElement('div')
        cell.className = 'cell'
        cell.id = f'cell-{i}'

        if state.board[i]:
            cell.classList.add('occupied', state.board[i].lower())
            cell.innerText = state.board[i]

        cell.addEventListener('click', on_cell_click)
        board_div.appendChild(cell)


def update_status(text):
    """更新状态文字"""
    document.getElementById('status-text').innerText = text


def update_s
