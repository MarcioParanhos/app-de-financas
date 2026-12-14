// Aposentado no pacote final de segurança.
//
// Antes, este arquivo promovia a conta proprietária pelo hash do
// e-mail e criava ou promovia admin a partir de variáveis de
// ambiente. Os dois caminhos foram removidos: admin é somente a
// marca isAdmin no banco (ver src/lib/admin.ts), gravada na conta
// proprietária pela migração 20261214193000.
//
// O arquivo ficou como registro inerte porque a publicação por
// snapshot não apaga arquivos do repositório. Nada importa daqui.
// Pode ser apagado no GitHub quando conveniente.
export {};
