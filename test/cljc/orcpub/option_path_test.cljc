(ns orcpub.option-path-test
  "apply-modifiers writes :option-path on each feature that a modifier adds
   to one of the four feature lists (ORC-464, patch D13,
   docs/pubdoor/patch-d13-option-path.md)."
  (:require [clojure.test :refer [deftest testing is]]
            [orcpub.modifiers :as mods]
            [orcpub.entity-spec :as es])
  #?(:cljs (:require-macros [orcpub.modifiers :as mods]
                            [orcpub.entity-spec :as es])))

(defn- with-path [modifier path]
  (assoc modifier ::mods/option-path path))

(def ^:private add-a
  (with-path (mods/modifier ?traits (conj (or ?traits []) {:name "A"})) [:race :elf]))

(def ^:private add-b
  (with-path (mods/modifier ?traits (conj ?traits {:name "B"})) [:class :fighter]))

(def ^:private add-e
  (with-path (mods/modifier ?traits (conj ?traits {:name "E"})) [:background :acolyte]))

(defn- paths
  "The name and the path of each trait, in order."
  [entity]
  (mapv (juxt :name :option-path) (:traits entity)))

(def ^:private base {:traits []})

(deftest two-modifiers-that-add
  (testing "each feature gets the path of its modifier"
    (is (= [["A" [:race :elf]] ["B" [:class :fighter]]]
           (paths (mods/apply-modifiers base [add-a add-b]))))))

(deftest modifier-that-removes-changes-and-adds
  (let [;; removes A, changes B and adds C
        replace-keep (with-path
                       (mods/modifier ?traits (conj (mapv #(assoc % :changed true)
                                                          (remove #(= "A" (:name %)) ?traits))
                                                    {:name "C"}))
                       [:feats :x])
        result (mods/apply-modifiers base [add-a add-b replace-keep])]
    (testing "the changed feature keeps its path and the new one gets the path of the modifier"
      (is (= [["B" [:class :fighter]] ["C" [:feats :x]]] (paths result)))
      (is (true? (:changed (first (:traits result))))))))

(deftest modifier-that-makes-each-feature-again
  (let [replace-new (with-path
                      (mods/modifier ?traits (mapv #(select-keys % [:name]) ?traits))
                      [:class :wizard])]
    (testing "each feature that the modifier makes again gets the path of that modifier"
      (is (= [["A" [:class :wizard]] ["B" [:class :wizard]]]
             (paths (mods/apply-modifiers base [add-a add-b replace-new])))))))

(deftest modifier-with-no-path
  (let [no-path (mods/modifier ?traits (conj ?traits {:name "D"}))]
    (testing "its feature gets no path, and the next modifier does not give it one"
      (let [result (mods/apply-modifiers base [add-a no-path add-e])]
        (is (= [["A" [:race :elf]] ["D" nil] ["E" [:background :acolyte]]] (paths result)))
        (is (not (contains? (second (:traits result)) :option-path)))))))

(deftest modifier-that-gives-a-lazy-sequence
  (let [replace-lazy (with-path
                       (mods/modifier ?traits (concat ?traits [{:name "L"}]))
                       [:background :sage])
        result (mods/apply-modifiers base [add-a replace-lazy add-e])]
    (testing "the paths are correct"
      (is (= [["A" [:race :elf]] ["L" [:background :sage]] ["E" [:background :acolyte]]]
             (paths result))))
    (testing "the list is a vector again"
      (is (vector? (:traits result)))
      (is (vector? (:traits (mods/apply-modifiers base [add-a replace-lazy])))))))

(deftest the-other-feature-lists
  (let [modifiers [(with-path (mods/modifier ?actions (conj (or ?actions []) {:name "Act"}))
                     [:class :fighter])
                   (with-path (mods/modifier ?bonus-actions (conj (or ?bonus-actions []) {:name "Bonus"}))
                     [:class :rogue])
                   (with-path (mods/modifier ?reactions (conj (or ?reactions []) {:name "React"}))
                     [:feats :sentinel])
                   (with-path (mods/modifier ?speed 30) [:race :human])]
        result (mods/apply-modifiers {} modifiers)]
    (testing "a feature of each list gets the path of its modifier"
      (is (= [{:name "Act" :option-path [:class :fighter]}] (:actions result)))
      (is (= [{:name "Bonus" :option-path [:class :rogue]}] (:bonus-actions result)))
      (is (= [{:name "React" :option-path [:feats :sentinel]}] (:reactions result))))
    (testing "a value that is not a feature list does not change"
      (is (= 30 (:speed result))))))
