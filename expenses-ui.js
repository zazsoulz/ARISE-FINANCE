(function(root){
  "use strict";

  function renderExpenses(){
    const profile =
      activeProfile();
  
    const stats =
      monthStats(
        profile,
        activeMonth
      );
  
    const expenses =
      profile.transactions
        .filter(
          t=>
            t.type==="expense" &&
            t.month===activeMonth
        )
        .slice()
        .reverse();
  
    document.getElementById(
      "page"
    ).innerHTML = `
      ${profileSwitcher()}
  
      <div class="grid">
  
        <div class="c12">
          <section class="card">
  
            <div
              style="
                display:flex;
                align-items:center;
                justify-content:space-between;
                gap:15px
              "
            >
  
              <div>
                <div class="kicker">
                  РАСХОДЫ
                </div>
  
                <h1 class="hero-title">
                  Деньги ушли —
                  ARISE это запомнил.
                </h1>
              </div>
  
              <button
                class="btn primary"
                id="newExpense"
              >
                + Расход
              </button>
  
            </div>
  
            <div class="sub">
              ${formatMonth(activeMonth)}
              ·
              Расходы:
              <strong>
                ${money(
                  stats.expenses
                )}
              </strong>
              ·
              Свободные:
              <strong
                class="${
                  stats.free<0
                    ?
                    "negative"
                    :
                    "positive"
                }"
              >
                ${money(
                  Math.max(
                    0,
                    stats.free
                  )
                )}
              </strong>
            </div>
  
          </section>
        </div>
  
  
        <div class="c4">
          <section class="card">
  
            <div class="kicker">
              СВОБОДНЫЕ ДЕНЬГИ
            </div>
  
            <div class="big-value positive">
              ${money(
                Math.max(
                  0,
                  stats.free
                )
              )}
            </div>
  
            <div
              class="sub"
              style="margin-top:8px"
            >
              Доступно по данным
              текущего месяца.
            </div>
  
          </section>
        </div>
  
  
        <div class="c4">
          <section class="card">
  
            <div class="kicker">
              РАСХОДЫ
            </div>
  
            <div class="big-value">
              ${money(
                stats.expenses
              )}
            </div>
  
            <div
              class="sub"
              style="margin-top:8px"
            >
              Всего расходов
              за ${formatMonth(
                activeMonth
              )}.
            </div>
  
          </section>
        </div>
  
  
        <div class="c4">
          <section class="card">
  
            <div class="kicker">
              ОПЕРАЦИИ
            </div>
  
            <div class="big-value">
              ${
                expenses.length
              }
            </div>
  
            <div
              class="sub"
              style="margin-top:8px"
            >
              Записей расходов
              в этом месяце.
            </div>
  
          </section>
        </div>
  
  
        <div class="c12">
          <section class="card">
  
            <div class="kicker">
              ИСТОРИЯ РАСХОДОВ
            </div>
  
            ${
              expenses.length
              ?
              expenses
                .map(
                  expenseRow
                )
                .join("")
              :
              `
                <div
                  class="empty"
                  style="margin-top:15px"
                >
                  В этом месяце
                  расходов пока нет.
                </div>
              `
            }
  
          </section>
        </div>
  
      </div>
    `;
  
    bindProfileSwitcher();
  
    document.getElementById(
      "newExpense"
    ).onclick =
      showExpenseModal;
  
    document
      .querySelectorAll(
        "[data-delete-expense]"
      )
      .forEach(
        button=>{
          button.onclick=()=>{
            if(
              confirm(
                "Удалить этот расход?"
              )
            ){
              deleteTransaction(
                profile,
                button.dataset
                  .deleteExpense
              );
  
              render();
            }
          };
        }
      );
  }
  
  function expenseRow(tx){
    return `
      <div class="row">
  
        <div class="row-left">
  
          <strong>
            - ${money(
              tx.amount,
              tx.currency
            )}
          </strong>
  
          <div class="tiny muted">
            ${escapeHTML(
              tx.categoryName
            )}
            ·
            ${
              escapeHTML(
                tx.source ||
                "Без описания"
              )
            }
            ·
            ${formatDate(tx.date)}
          </div>
  
          ${
            tx.note
            ?
            `
              <div
                class="tiny muted"
                style="margin-top:4px"
              >
                ${escapeHTML(
                  tx.note
                )}
              </div>
            `
            :
            ""
          }
  
        </div>
  
        <div class="row-right">
  
          <button
            class="btn small-btn danger"
            data-delete-expense="${tx.id}"
          >
            Удалить
          </button>
  
        </div>
  
      </div>
    `;
  }

  root.renderExpenses=renderExpenses;
  root.expenseRow=expenseRow;
})(typeof globalThis!=="undefined"?globalThis:window);
