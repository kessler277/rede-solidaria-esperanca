-- Rede Solidaria Esperanca - PIE II - Atividade 2
-- Estrutura do banco de dados de gestao de doacoes
-- Atencao: executar este arquivo apaga e recria o banco do projeto.

SET NAMES utf8mb4;
DROP DATABASE IF EXISTS rede_solidaria_esperanca;
CREATE DATABASE rede_solidaria_esperanca
    CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE rede_solidaria_esperanca;

CREATE TABLE doador (
    id_doador INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(150) NOT NULL,
    cpf VARCHAR(14) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    telefone VARCHAR(20),
    data_cadastro DATE NOT NULL,
    ativo BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB;

CREATE TABLE beneficiario (
    id_beneficiario INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(150) NOT NULL,
    cpf VARCHAR(14) NOT NULL UNIQUE,
    telefone VARCHAR(20),
    endereco VARCHAR(200) NOT NULL,
    quantidade_familiares INT NOT NULL DEFAULT 1,
    data_cadastro DATE NOT NULL,
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    CHECK (quantidade_familiares > 0)
) ENGINE=InnoDB;

CREATE TABLE usuario (
    id_usuario INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(150) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    senha_hash VARCHAR(255) NOT NULL,
    perfil ENUM('coordenador', 'voluntario') NOT NULL DEFAULT 'voluntario',
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    data_cadastro TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE categoria (
    id_categoria INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL UNIQUE,
    descricao VARCHAR(255)
) ENGINE=InnoDB;

CREATE TABLE item (
    id_item INT AUTO_INCREMENT PRIMARY KEY,
    id_categoria INT NOT NULL,
    nome VARCHAR(150) NOT NULL,
    quantidade INT NOT NULL DEFAULT 0,
    prioridade ENUM('baixa', 'media', 'alta') NOT NULL DEFAULT 'media',
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    FOREIGN KEY (id_categoria) REFERENCES categoria(id_categoria),
    CHECK (quantidade >= 0)
) ENGINE=InnoDB;

CREATE TABLE doacao (
    id_doacao INT AUTO_INCREMENT PRIMARY KEY,
    id_doador INT NOT NULL,
    id_usuario INT NOT NULL,
    data_doacao DATE NOT NULL,
    descricao TEXT NOT NULL,
    status ENUM('pendente', 'entregue', 'cancelada') NOT NULL DEFAULT 'pendente',
    data_entrega DATE,
    data_criacao TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_doador) REFERENCES doador(id_doador),
    FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario),
    CHECK (data_entrega IS NULL OR data_entrega >= data_doacao)
) ENGINE=InnoDB;

-- Relacionamento N:N entre doacao e item.
CREATE TABLE doacao_item (
    id_doacao INT NOT NULL,
    id_item INT NOT NULL,
    quantidade INT NOT NULL,
    PRIMARY KEY (id_doacao, id_item),
    FOREIGN KEY (id_doacao) REFERENCES doacao(id_doacao),
    FOREIGN KEY (id_item) REFERENCES item(id_item),
    CHECK (quantidade > 0)
) ENGINE=InnoDB;

CREATE TABLE entrega (
    id_entrega INT AUTO_INCREMENT PRIMARY KEY,
    id_beneficiario INT NOT NULL,
    id_usuario INT NOT NULL,
    data_entrega DATE NOT NULL,
    observacao VARCHAR(255),
    FOREIGN KEY (id_beneficiario) REFERENCES beneficiario(id_beneficiario),
    FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario)
) ENGINE=InnoDB;

-- Relacionamento N:N entre entrega e item.
CREATE TABLE entrega_item (
    id_entrega INT NOT NULL,
    id_item INT NOT NULL,
    quantidade INT NOT NULL,
    PRIMARY KEY (id_entrega, id_item),
    FOREIGN KEY (id_entrega) REFERENCES entrega(id_entrega),
    FOREIGN KEY (id_item) REFERENCES item(id_item),
    CHECK (quantidade > 0)
) ENGINE=InnoDB;

-- O saldo de estoque sera atualizado pela aplicacao em uma etapa posterior.
