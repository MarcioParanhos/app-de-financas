// Aposentado no pacote final de segurança.
//
// Antes, este arquivo reconhecia a conta proprietária pelo hash do
// e-mail. Esse reconhecimento foi removido: admin é somente a
// marca isAdmin no banco (ver src/lib/admin.ts), gravada na conta
// proprietária pela migração 20261214193000.
//
// O arquivo ficou como registro inerte, sem hash e sem função,
// porque a publicação por snapshot não apaga arquivos do
// repositório. Nada importa daqui. Pode ser apagado no GitHub
// quando conveniente.
export {};
