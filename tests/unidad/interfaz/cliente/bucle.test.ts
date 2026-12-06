// Tests de la intención lista del paso 5 del bucle semanal (BUCL-3.1): con «mantener», siempre; con «otra», solo si los
// dos campos tienen algo más que espacios; con cualquier otro modo, no.
import { describe, expect, it } from 'vitest';
import { intencionLista } from '../../../../src/interfaz/cliente/bucle.ts';

describe('intencionLista (BUCL-3.1)', () => {
  it('con «mantener» está lista aunque los campos estén vacíos o con espacios', () => {
    expect(intencionLista('mantener', '', '')).toBe(true);
    expect(intencionLista('mantener', '  ', '\t')).toBe(true);
    expect(intencionLista('mantener', 'si', 'entonces')).toBe(true);
  });

  it('con «otra» y los dos campos escritos está lista', () => {
    expect(intencionLista('otra', 'si falla', 'repaso')).toBe(true);
  });

  it('con «otra» y un solo carácter en cada campo está lista', () => {
    expect(intencionLista('otra', 'a', 'b')).toBe(true);
  });

  it('con «otra» y el texto rodeado de espacios está lista', () => {
    expect(intencionLista('otra', '  si falla ', ' repaso  ')).toBe(true);
  });

  it('con «otra» y «si» vacío no está lista', () => {
    expect(intencionLista('otra', '', 'repaso')).toBe(false);
  });

  it('con «otra» y «entonces» vacío no está lista', () => {
    expect(intencionLista('otra', 'si falla', '')).toBe(false);
  });

  it('con «otra» y los dos vacíos no está lista', () => {
    expect(intencionLista('otra', '', '')).toBe(false);
  });

  it('con «otra» y un campo solo de espacios no está lista, sea cual sea', () => {
    expect(intencionLista('otra', '   ', 'repaso')).toBe(false);
    expect(intencionLista('otra', 'si falla', '   ')).toBe(false);
  });

  it('con «otra» y un campo solo de tabuladores o saltos de línea no está lista', () => {
    expect(intencionLista('otra', '\t\t', 'repaso')).toBe(false);
    expect(intencionLista('otra', 'si falla', '\n\r\n')).toBe(false);
    expect(intencionLista('otra', ' \t\n ', ' \n\t ')).toBe(false);
  });

  it('sin modo elegido no está lista, tengan lo que tengan los campos', () => {
    expect(intencionLista(null, 'si falla', 'repaso')).toBe(false);
    expect(intencionLista(null, '', '')).toBe(false);
  });

  it('con un modo desconocido no está lista, aunque los campos estén escritos', () => {
    expect(intencionLista('', 'si falla', 'repaso')).toBe(false);
    expect(intencionLista('Mantener', '', '')).toBe(false);
    expect(intencionLista('Otra', 'si falla', 'repaso')).toBe(false);
    expect(intencionLista('otro', 'si falla', 'repaso')).toBe(false);
  });
});
