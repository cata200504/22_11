document.getElementById("data-form").addEventListener("submit", function(event) {
    event.preventDefault();

    // Leer datos del usuario
    const objectiveFunction = document.getElementById("objective-function").value.split(",").map(Number);
    const constraints = document.getElementById("constraints").value.split("\n").map(line => {
        const parts = line.split("<=");
        return {
            coefficients: parts[0].split(",").map(Number),
            value: Number(parts[1])
        };
    });

    // Resolver el problema usando el método Simplex
    const solution = simplexMethod(objectiveFunction, constraints);

    // Mostrar resultados
    document.getElementById("optimal-solution").textContent = `Solución Óptima: ${solution.optimalValue}`;
    document.getElementById("results").classList.remove("hidden");

    // Generar gráfica
    const ctx = document.getElementById("results-chart").getContext("2d");
    new Chart(ctx, {
        type: "bar",
        data: {
            labels: solution.variables.map((_, i) => `x${i + 1}`),
            datasets: [{
                label: "Valores de las Variables",
                data: solution.variables,
                backgroundColor: "rgba(75, 192, 192, 0.2)",
                borderColor: "rgba(75, 192, 192, 1)",
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: 'top',
                },
                title: {
                    display: true,
                    text: 'Resultados del Método Simplex'
                }
            }
        }
    });
});

function simplexMethod(objectiveFunction, constraints) {
    // Implementación básica del método Simplex
    // Nota: Esta es una versión simplificada y puede requerir ajustes para casos complejos

    const numVariables = objectiveFunction.length;
    const tableau = [];

    // Construir el tableau inicial
    constraints.forEach(constraint => {
        tableau.push([...constraint.coefficients, ...Array(constraints.length).fill(0), constraint.value]);
    });

    tableau.forEach((row, i) => {
        row[numVariables + i] = 1; // Variables de holgura
    });

    tableau.push([...objectiveFunction.map(c => -c), ...Array(constraints.length + 1).fill(0)]);

    // Método Simplex iterativo
    while (true) {
        const lastRow = tableau[tableau.length - 1];
        const pivotColumn = lastRow.findIndex(value => value < 0);

        if (pivotColumn === -1) break; // Óptimo alcanzado

        let pivotRow = -1;
        let minRatio = Infinity;

        for (let i = 0; i < tableau.length - 1; i++) {
            const ratio = tableau[i][tableau[i].length - 1] / tableau[i][pivotColumn];
            if (ratio > 0 && ratio < minRatio) {
                minRatio = ratio;
                pivotRow = i;
            }
        }

        if (pivotRow === -1) throw new Error("Problema no acotado");

        // Realizar pivoteo
        const pivotValue = tableau[pivotRow][pivotColumn];
        tableau[pivotRow] = tableau[pivotRow].map(value => value / pivotValue);

        for (let i = 0; i < tableau.length; i++) {
            if (i !== pivotRow) {
                const rowFactor = tableau[i][pivotColumn];
                tableau[i] = tableau[i].map((value, j) => value - rowFactor * tableau[pivotRow][j]);
            }
        }
    }

    // Extraer solución
    const variables = Array(numVariables).fill(0);
    tableau.slice(0, -1).forEach(row => {
        const basicVarIndex = row.findIndex((value, i) => value === 1 && i < numVariables);
        if (basicVarIndex !== -1) {
            variables[basicVarIndex] = row[row.length - 1];
        }
    });

    const optimalValue = tableau[tableau.length - 1][tableau[0].length - 1];

    return { variables, optimalValue };
}

document.getElementById("generate-table").addEventListener("click", function() {
    const numProducts = parseInt(document.getElementById("num-products").value);
    const numRestrictions = parseInt(document.getElementById("num-restrictions").value);

    if (isNaN(numProducts) || isNaN(numRestrictions) || numProducts <= 0 || numRestrictions <= 0) {
        alert("Por favor, ingrese valores válidos para el número de productos y restricciones.");
        return;
    }

    const tableContainer = document.getElementById("table-container");
    tableContainer.innerHTML = "";

    const objectiveContainer = document.getElementById("objective-container");
    objectiveContainer.innerHTML = "";

    for (let i = 0; i < numProducts; i++) {
        const input = document.createElement("input");
        input.type = "number";
        input.placeholder = `Ganancia/X${i + 1}`;
        input.className = "objective-input";
        objectiveContainer.appendChild(input);
    }

    document.getElementById("objective-function").classList.remove("hidden");

    for (let i = 0; i < numRestrictions; i++) {
        const row = document.createElement("div");
        row.className = "form-group";

        const label = document.createElement("label");
        label.textContent = `Restricción ${i + 1}: Consumo por Producto:`;
        row.appendChild(label);

        for (let j = 0; j < numProducts; j++) {
            const input = document.createElement("input");
            input.type = "number";
            input.placeholder = `x${j + 1}`;
            input.className = "constraint-input";
            row.appendChild(input);
        }

        const limitInput = document.createElement("input");
        limitInput.type = "number";
        limitInput.placeholder = `≤ Límite (b${i + 1})`;
        limitInput.className = "limit-input";
        row.appendChild(limitInput);

        tableContainer.appendChild(row);
    }

    document.getElementById("input-table").classList.remove("hidden");
});

document.getElementById("maximize").addEventListener("click", function() {
    const objectiveInputs = document.querySelectorAll(".objective-input");
    const constraintRows = document.querySelectorAll("#table-container .form-group");

    const objectiveFunction = Array.from(objectiveInputs).map(input => parseFloat(input.value));
    const constraints = Array.from(constraintRows).map(row => {
        const inputs = row.querySelectorAll("input");
        const coefficients = Array.from(inputs).slice(0, -1).map(input => parseFloat(input.value));
        const limit = parseFloat(inputs[inputs.length - 1].value);
        return { coefficients, value: limit };
    });

    if (objectiveFunction.some(isNaN) || constraints.some(constraint => constraint.coefficients.some(isNaN) || isNaN(constraint.value))) {
        alert("Por favor, complete todos los campos con valores válidos.");
        return;
    }

    try {
        const solution = simplexMethod(objectiveFunction, constraints);

        const optimalSolutionText = `Ganancia Máxima: ${solution.optimalValue}`;
        const optimalCombinationText = `Combinación Óptima de Producción: ${solution.variables.map((value, i) => `x${i + 1} = ${value}`).join(", ")}`;
        const conclusionText = `Conclusión: Para maximizar las ganancias, se recomienda producir en las cantidades indicadas en la combinación óptima. Esto asegura el uso eficiente de los recursos disponibles.`;

        document.getElementById("optimal-solution").innerHTML = `<p>${optimalSolutionText}</p><p>${optimalCombinationText}</p><p>${conclusionText}</p>`;
        document.getElementById("results").classList.remove("hidden");

        const ctx = document.getElementById("results-chart").getContext("2d");
        new Chart(ctx, {
            type: "bar",
            data: {
                labels: solution.variables.map((_, i) => `x${i + 1}`),
                datasets: [{
                    label: "Valores de las Variables",
                    data: solution.variables,
                    backgroundColor: "rgba(75, 192, 192, 0.2)",
                    borderColor: "rgba(75, 192, 192, 1)",
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        position: 'top',
                    },
                    title: {
                        display: true,
                        text: 'Resultados del Método Simplex'
                    }
                }
            }
        });
    } catch (error) {
        alert("Error al calcular la solución: " + error.message);
    }
});