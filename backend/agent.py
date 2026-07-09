from llm import generate_sql
from database import fetch_query, execute_query
import pandas as pd

# Allowed SQL Commands
ALLOWED = ("SELECT", "INSERT", "UPDATE", "DELETE")


def ask_ai(question):
    """
    Takes English question
    Returns:
        answer, sql, data
    """

    sql = generate_sql(question)

    sql_upper = sql.upper().strip()

    # Safety Check
    if not sql_upper.startswith(ALLOWED):
        return (
            "❌ Unsafe Query Blocked!",
            sql,
            None
        )

    try:

        # SELECT Query
        if sql_upper.startswith("SELECT"):

            rows = fetch_query(sql)

            if not rows:
                return (
                    "No Data Found",
                    sql,
                    pd.DataFrame()
                )

            df = pd.DataFrame(rows)

            return (
                f"Found {len(df)} record(s).",
                sql,
                df
            )

        # INSERT / UPDATE / DELETE
        else:

            execute_query(sql)

            return (
                "✅ Database Updated Successfully!",
                sql,
                None
            )

    except Exception as e:

        return (
            f"❌ Error: {e}",
            sql,
            None
        )


# -------------------------------
# Terminal Testing
# -------------------------------

if __name__ == "__main__":

    print("========== AI SQL Agent ==========")

    while True:

        question = input("\nAsk (type exit to quit): ")

        if question.lower() == "exit":
            break

        answer, sql, data = ask_ai(question)

        print("\nGenerated SQL:")
        print(sql)

        print("\nAnswer:")
        print(answer)

        if isinstance(data, pd.DataFrame):

            if data.empty:
                print("\nNo Data Found")

            else:
                print("\nResult:\n")
                print(data.to_string(index=False))
