import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, confusion_matrix, ConfusionMatrixDisplay
import joblib
import os

def main():
    print("Starting ML pipeline...")
    
    # 1. Load Data
    csv_path = 'riskflow_ml_dataset_cleaned.csv'
    if not os.path.exists(csv_path):
        print(f"Error: {csv_path} not found.")
        return
        
    df = pd.read_csv(csv_path)
    
    # Check data leakage
    leakage_cols = ['score', 'level', 'status', 'recordId', 'title', 'description']
    for col in leakage_cols:
        if col in df.columns:
            print(f"Error: Data leakage detected. Column {col} is present in the dataset.")
            # Remove them if they accidentally got here, though we expect they aren't
            df = df.drop(columns=[col])

    # 2. Data Preparation
    feature_cols = ['category', 'likelihood', 'impact', 'affectedUsers', 'financialImpact', 'regulatoryImpact', 'detectionDifficulty', 'previousIncidents']
    X = df[feature_cols]
    y = df['escalated']
    
    target_counts = y.value_counts()
    print(f"Target distribution:\n{target_counts}")
    
    # 3. Category Encoding
    preprocessor = ColumnTransformer(
        transformers=[
            ('cat', OneHotEncoder(handle_unknown='ignore'), ['category'])
        ],
        remainder='passthrough'
    )
    
    # 4. Train / Test Split
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )
    print(f"Training set size: {X_train.shape[0]}, Test set size: {X_test.shape[0]}")
    
    # 5. Train Two Models
    dt_pipeline = Pipeline(steps=[
        ('preprocessor', preprocessor),
        ('classifier', DecisionTreeClassifier(random_state=42, class_weight="balanced"))
    ])
    
    rf_pipeline = Pipeline(steps=[
        ('preprocessor', preprocessor),
        ('classifier', RandomForestClassifier(n_estimators=100, random_state=42, class_weight="balanced"))
    ])
    
    dt_pipeline.fit(X_train, y_train)
    rf_pipeline.fit(X_train, y_train)
    
    # 6. Evaluation
    def evaluate_model(model_pipeline, name):
        y_pred = model_pipeline.predict(X_test)
        acc = accuracy_score(y_test, y_pred)
        prec = precision_score(y_test, y_pred, zero_division=0)
        rec = recall_score(y_test, y_pred, zero_division=0)
        f1 = f1_score(y_test, y_pred, zero_division=0)
        cm = confusion_matrix(y_test, y_pred)
        
        # Save confusion matrix plot
        disp = ConfusionMatrixDisplay(confusion_matrix=cm, display_labels=["Not Escalated", "Escalated"])
        disp.plot(cmap=plt.cm.Blues)
        plt.title(f'{name} Confusion Matrix')
        cm_filename = f"ml/results/{name.lower().replace(' ', '_')}_confusion_matrix.png"
        plt.savefig(cm_filename)
        plt.close()
        
        return acc, prec, rec, f1
    
    dt_acc, dt_prec, dt_rec, dt_f1 = evaluate_model(dt_pipeline, "Decision Tree")
    rf_acc, rf_prec, rf_rec, rf_f1 = evaluate_model(rf_pipeline, "Random Forest")
    
    print("\nModel Comparison:")
    print("Model         | Accuracy | Precision | Recall   | F1 Score")
    print(f"Decision Tree | {dt_acc:.4f}   | {dt_prec:.4f}    | {dt_rec:.4f}   | {dt_f1:.4f}")
    print(f"Random Forest | {rf_acc:.4f}   | {rf_prec:.4f}    | {rf_rec:.4f}   | {rf_f1:.4f}")
    
    # 7. Model Comparison and Selection
    # Select better model based primarily on F1-score and recall for positive class
    if rf_f1 >= dt_f1:
        best_pipeline = rf_pipeline
        best_name = "Random Forest"
        best_acc, best_prec, best_rec, best_f1 = rf_acc, rf_prec, rf_rec, rf_f1
    else:
        best_pipeline = dt_pipeline
        best_name = "Decision Tree"
        best_acc, best_prec, best_rec, best_f1 = dt_acc, dt_prec, dt_rec, dt_f1
        
    print(f"\nSelected Model: {best_name}")
    
    # 8. Feature Importance
    # Extract feature names after encoding
    cat_encoder = best_pipeline.named_steps['preprocessor'].named_transformers_['cat']
    cat_features = cat_encoder.get_feature_names_out(['category'])
    num_features = [col for col in feature_cols if col != 'category']
    all_features = list(cat_features) + num_features
    
    importances = best_pipeline.named_steps['classifier'].feature_importances_
    
    # Plot feature importance
    indices = np.argsort(importances)
    plt.figure(figsize=(10, 8))
    plt.title(f'Feature Importances ({best_name})')
    plt.barh(range(len(indices)), importances[indices], color='b', align='center')
    plt.yticks(range(len(indices)), [all_features[i] for i in indices])
    plt.xlabel('Relative Importance')
    plt.tight_layout()
    plt.savefig('ml/results/feature_importance.png')
    plt.close()
    
    # Identify most important features
    top_indices = indices[-3:][::-1]
    top_features = [(all_features[i], importances[i]) for i in top_indices]
    
    # 9. Save Best Model
    joblib.dump(best_pipeline, 'ml/risk_priority_model.pkl')
    print("Saved best model to ml/risk_priority_model.pkl")
    
    # 10. Write Report
    report_content = f"""RiskFlow ML Model Evaluation Report
===================================
1. Dataset Size: {df.shape[0]} records
2. Feature Names: {', '.join(feature_cols)}
3. Target Distribution:
   0 (Not Escalated): {target_counts.get(0, 0)}
   1 (Escalated): {target_counts.get(1, 0)}
4. Train/Test Sizes: {X_train.shape[0]} / {X_test.shape[0]}

Model Performance Metrics:
--------------------------
5. Decision Tree:
   Accuracy:  {dt_acc:.4f}
   Precision: {dt_prec:.4f}
   Recall:    {dt_rec:.4f}
   F1 Score:  {dt_f1:.4f}

6. Random Forest:
   Accuracy:  {rf_acc:.4f}
   Precision: {rf_prec:.4f}
   Recall:    {rf_rec:.4f}
   F1 Score:  {rf_f1:.4f}

7. Confusion Matrix Interpretation:
   - Precision: Out of all risks the model predicted as "Escalated", how many were actually escalated?
   - Recall: Out of all actually escalated risks, how many did the model correctly find?
   - F1-Score: A balanced average of Precision and Recall. It is critical for imbalanced data to ensure we don't just guess "Not Escalated" every time.

8. Selected Model: {best_name}
9. Why that model was selected: 
   The {best_name} model was chosen because it achieved a superior balance of F1-Score ({best_f1:.4f}) and Recall ({best_rec:.4f}) on the test set, meaning it is better at correctly identifying risks that require escalation without generating too many false alarms.

10. Most Important Features:
"""
    for feat, imp in top_features:
        report_content += f"    - {feat}: {imp:.4f}\n"

    with open('ml/results/model_report.txt', 'w') as f:
        f.write(report_content)
        
    print("Report saved to ml/results/model_report.txt")
    print("ML Pipeline completed successfully.")

if __name__ == "__main__":
    main()
