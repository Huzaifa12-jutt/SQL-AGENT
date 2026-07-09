from langchain_groq import ChatGroq
from langchain_core.messages import SystemMessage, HumanMessage

from config import GROQ_API_KEY, MODEL_NAME
from prompts import SYSTEM_PROMPT

llm = ChatGroq(
    api_key=GROQ_API_KEY,
    model=MODEL_NAME,
    temperature=0
)

def generate_sql(user_question):

    response = llm.invoke([

        SystemMessage(content=SYSTEM_PROMPT),

        HumanMessage(content=user_question)

    ])

    return response.content.strip()
