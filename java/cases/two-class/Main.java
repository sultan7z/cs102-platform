public class Main {
    public static void main(String[] args) {
        BankAccount first = new BankAccount("Sara", 500);
        BankAccount second = new BankAccount("Omar", 80.5);
        System.out.println(first.withdraw(120));
        System.out.println(second.withdraw(100));
        System.out.println(first);
        System.out.println(second);
        System.out.println("Accounts: " + BankAccount.getCount());
    }
}
