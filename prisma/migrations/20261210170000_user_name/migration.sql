-- Nome de exibição do usuário. Nullable: contas existentes seguem
-- funcionando sem nome (a interface usa a parte do e-mail como reserva)
-- até a pessoa preencher em Configurações.
ALTER TABLE "User" ADD COLUMN "name" TEXT;
