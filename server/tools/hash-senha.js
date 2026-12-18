// Uso: npm run hash-senha -- "minha-senha-forte"
const { hashPassword } = require('../auth');
const senha = process.argv[2];
if (!senha || senha.length < 10) {
  console.error('Informe uma senha com pelo menos 10 caracteres:  npm run hash-senha -- "minha-senha"');
  process.exit(1);
}
console.log(`ADMIN_PASSWORD_HASH=${hashPassword(senha)}`);
