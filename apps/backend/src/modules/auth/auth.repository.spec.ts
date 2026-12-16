import { getPool } from '../../config/database.config';
import { AuthRepository, CreateUserInput, UserRecord } from './auth.repository';

jest.mock('../../config/database.config', () => ({
    getPool: jest.fn(),
}));

describe('AuthRepository.createUser', () => {
    it('encrypts the Fayda ID before inserting it into the bytea column', async () => {
        const statements: Array<{ text: string; values: unknown[] }> = [];
        const user: UserRecord = {
            id: 'user-id',
            phone: '+251911000000',
            email: 'user@example.com',
            first_name: 'Test',
            last_name: 'User',
            fayda_id: '',
            telegram_handle: null,
            password_hash: 'password-hash',
            role: 'participant',
            is_active: true,
            created_at: new Date(),
            failed_login_attempts: 0,
            lockout_stage: 0,
            locked_until: null,
        };

        const transaction = jest.fn(
            async (strings: TemplateStringsArray, ...values: unknown[]) => {
                const text = strings.join(' ');
                statements.push({ text, values });
                return text.includes('INSERT INTO users') ? [user] : [];
            },
        );
        const pool = {
            begin: jest.fn(
                (callback: (tx: typeof transaction) => Promise<UserRecord>) =>
                    callback(transaction),
            ),
        } as unknown as ReturnType<typeof getPool>;
        jest.mocked(getPool).mockReturnValue(pool);

        const input: CreateUserInput = {
            phone: '+251911000000',
            email: 'user@example.com',
            password_hash: 'password-hash',
            first_name: 'Test',
            last_name: 'User',
            fayda_id: '1234567890123456',
            fayda_id_hash: 'fayda-hash',
            fayda_id_encryption_key: 'test-encryption-key',
        };

        await new AuthRepository().createUser(input);

        const userInsert = statements.find(({ text }) => text.includes('INSERT INTO users'));
        expect(userInsert?.text).toContain('pgp_sym_encrypt(');
        expect(userInsert?.values).toContain(input.fayda_id);
        expect(userInsert?.values).toContain(input.fayda_id_encryption_key);
    });
});
