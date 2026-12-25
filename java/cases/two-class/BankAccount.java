public class BankAccount {
    private static int count = 0;
    private final String owner;
    private double balance;

    public BankAccount(String owner, double balance) {
        this.owner = owner;
        this.balance = balance;
        count++;
    }

    public boolean withdraw(double amount) {
        if (amount <= 0 || amount > balance) {
            return false;
        }
        balance -= amount;
        return true;
    }

    public static int getCount() {
        return count;
    }

    @Override
    public String toString() {
        return owner + ": " + balance;
    }
}
